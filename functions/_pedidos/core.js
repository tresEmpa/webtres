/**
 * Núcleo del sistema de pedidos (carta + panel). Sin dependencias.
 * Todas las escrituras críticas van en UN lote (db.batch) = una transacción:
 * o se aplica todo o no se aplica nada.
 *
 * Anti-duplicados: el id del pedido lo genera el cliente (UUID) y es clave primaria.
 * Anti-sobreventa: guardia en el lote + CHECK (stock >= 0) en la base.
 */

/** Nombre/mesa normalizado: sin espacios de más y con mayúscula inicial ("juan  perez" = "Juan Perez"). */
export const normMesa = (m) => String(m ?? '').trim().replace(/\s+/g, ' ').slice(0, 20).toLowerCase()
  .replace(/(^|\s)(\p{L})/gu, (_, s, c) => s + c.toUpperCase());

export const TOPE_POR_RENGLON = 99;
export const TOPE_RENGLONES = 20;
const RE_ID = /^[A-Za-z0-9-]{16,64}$/;

const ahora = () => new Date().toISOString();

export class ErrorPedido extends Error {
  constructor(codigo, detalle) {
    super(codigo);
    this.codigo = codigo;
    this.detalle = detalle;
  }
}

// ---------- Jornada ----------

/** Último corte de las 06:00 de Argentina (09:00 UTC) anterior o igual a `ahoraMs`. */
export function ultimoCorte(ahoraMs = Date.now()) {
  const d = new Date(ahoraMs);
  let c = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 9, 0, 0);
  if (c > ahoraMs) c -= 86400000;
  return new Date(c).toISOString();
}

export async function jornadaAbierta(db) {
  const j = await db.prepare('SELECT * FROM jornadas WHERE cerrada_en IS NULL ORDER BY id DESC LIMIT 1').first();
  if (!j) return j;
  // Si se olvidaron de cerrarla, se cierra sola a las 6 de la mañana.
  const corte = ultimoCorte();
  if (j.abierta_en < corte) {
    await db.prepare('UPDATE jornadas SET cerrada_en = ? WHERE id = ? AND cerrada_en IS NULL').bind(corte, j.id).run();
    return null;
  }
  return j;
}

export async function abrirJornada(db) {
  const j = await jornadaAbierta(db);
  if (j) return j; // idempotente
  await db.prepare('INSERT INTO jornadas (abierta_en) VALUES (?)').bind(ahora()).run();
  return jornadaAbierta(db);
}

export async function cerrarJornada(db) {
  const j = await jornadaAbierta(db);
  if (!j) return null;
  await db.prepare('UPDATE jornadas SET cerrada_en = ? WHERE id = ?').bind(ahora(), j.id).run();
  return j;
}

/** La última noche, si cerró hace poco y todavía se puede reabrir (antes del corte de las 6). */
export async function jornadaReabrible(db) {
  if (await jornadaAbierta(db)) return null;
  const j = await db.prepare('SELECT * FROM jornadas ORDER BY id DESC LIMIT 1').first();
  return j && j.abierta_en >= ultimoCorte() ? j : null;
}

/** Deshace un cierre apurado: sigue la misma noche, con sus pedidos y cuentas. */
export async function reabrirJornada(db) {
  const j = await jornadaReabrible(db);
  if (!j) throw new ErrorPedido('no_se_puede_reabrir');
  await db.prepare('UPDATE jornadas SET cerrada_en = NULL WHERE id = ?').bind(j.id).run();
  return jornadaAbierta(db);
}

/** Manda la cuenta a todos los celulares de la noche que deben. Repetirlo la vuelve a mostrar. */
export async function pedirCobro(db, jornadaId) {
  await db.prepare('UPDATE jornadas SET cobro_en = ? WHERE id = ?').bind(ahora(), jornadaId).run();
  return db.prepare('SELECT * FROM jornadas WHERE id = ?').bind(jornadaId).first();
}

/**
 * Resumen de una noche: por nombre, total pedido, lo marcado como pagado y lo que resta cobrar.
 * Mismo criterio que la pestaña Cuentas: lo pedido suma; de un pedido anulado, solo lo entregado.
 */
export async function resumenJornada(db, jornadaId) {
  const j = await db.prepare('SELECT * FROM jornadas WHERE id = ?').bind(jornadaId).first();
  if (!j) return null;
  const { results } = await db.prepare(
    `SELECT p.mesa, SUM(CASE WHEN p.anulado_en IS NULL THEN r.cantidad ELSE r.entregadas END * r.precio) AS total
     FROM renglones r JOIN pedidos p ON p.id = r.pedido_id WHERE p.jornada_id = ? GROUP BY p.mesa`,
  ).bind(jornadaId).all();
  const { results: cs } = await db.prepare('SELECT mesa, pagado, medio FROM cuentas WHERE jornada_id = ?').bind(jornadaId).all();
  const pag = new Map(cs.map((c) => [c.mesa, c]));
  const cuentas = results.filter((r) => r.total > 0).map((r) => {
    const c = pag.get(r.mesa);
    const pagado = c?.pagado || 0;
    return { mesa: r.mesa, total: r.total, pagado, saldo: Math.max(0, r.total - pagado), medio: c?.medio ?? null };
  }).sort((a, b) => b.saldo - a.saldo || a.mesa.localeCompare(b.mesa));
  const suma = (k) => cuentas.reduce((s, c) => s + c[k], 0);
  return { jornada: j, cuentas, total: suma('total'), cobrado: suma('pagado'), porCobrar: suma('saldo') };
}

// ---------- Menú ----------

export async function menu(db) {
  const { results } = await db
    .prepare('SELECT * FROM productos WHERE activo = 1 ORDER BY orden, nombre')
    .all();
  return results.map(vistaProducto);
}

function vistaProducto(p) {
  let disponible;
  let quedan = null;
  if (p.control === 'ninguno') disponible = true;
  else if (p.control === 'hayno' || p.modo === 'manual') disponible = p.disponible === 1;
  else {
    quedan = p.stock;
    disponible = p.stock > 0;
  }
  return {
    id: p.id, nombre: p.nombre, detalle: p.detalle || null, categoria: p.categoria, precio: p.precio,
    control: p.control, modo: p.modo, disponible, quedan,
  };
}

// ---------- Crear pedido ----------

function validar(entrada) {
  const { id, mesa, items } = entrada || {};
  if (typeof id !== 'string' || !RE_ID.test(id)) throw new ErrorPedido('id_invalido');
  const m = typeof mesa === 'string' ? normMesa(mesa) : '';
  if (!m || m.length > 20) throw new ErrorPedido('mesa_invalida');
  if (!Array.isArray(items) || items.length === 0 || items.length > TOPE_RENGLONES)
    throw new ErrorPedido('items_invalidos');
  const juntos = new Map(); // mismo producto repetido -> se suma
  for (const it of items) {
    const c = it && it.cantidad;
    if (!it || typeof it.producto_id !== 'string' || !Number.isInteger(c) || c < 1)
      throw new ErrorPedido('items_invalidos');
    juntos.set(it.producto_id, (juntos.get(it.producto_id) || 0) + c);
  }
  for (const c of juntos.values()) if (c > TOPE_POR_RENGLON) throw new ErrorPedido('tope_cantidad');
  const num = Number.isInteger(entrada.numero) && entrada.numero >= 1 && entrada.numero <= 99 ? entrada.numero : null;
  return { id, mesa: m, numero: num, items: [...juntos].map(([producto_id, cantidad]) => ({ producto_id, cantidad })) };
}

export async function crearPedido(db, entrada, { origen = 'cliente', dispositivo = null } = {}) {
  const { id, mesa, numero, items } = validar(entrada);

  // Reintento del mismo pedido: se devuelve el original, no se crea otro.
  const previo = await obtenerPedido(db, id);
  if (previo) return { duplicado: true, pedido: previo };

  const jornada = await jornadaAbierta(db);
  if (!jornada) throw new ErrorPedido('cerrado');

  // Un celular = un nombre por noche: si ya pidió, no puede cambiarlo (evita cuentas partidas).
  if (origen === 'cliente' && dispositivo) {
    const mio = await db.prepare(
      'SELECT mesa FROM pedidos WHERE jornada_id = ? AND dispositivo = ? ORDER BY creado_en LIMIT 1',
    ).bind(jornada.id, dispositivo).first();
    if (mio && mio.mesa !== mesa) throw new ErrorPedido('nombre_fijo', mio.mesa);
  }

  // Mismo nombre desde otro celular = otra persona: se pide que lo diferencie.
  if (origen === 'cliente' && dispositivo) {
    const choque = await db.prepare(
      'SELECT 1 FROM pedidos WHERE jornada_id = ? AND mesa = ? AND dispositivo IS NOT NULL AND dispositivo != ? LIMIT 1',
    ).bind(jornada.id, mesa, dispositivo).first();
    if (choque) throw new ErrorPedido('nombre_ocupado');
  }

  const ids = items.map((i) => i.producto_id);
  const { results: prods } = await db
    .prepare(`SELECT * FROM productos WHERE id IN (${ids.map(() => '?').join(',')})`)
    .bind(...ids)
    .all();
  const porId = new Map(prods.map((p) => [p.id, p]));
  for (const it of items) if (!porId.get(it.producto_id)?.activo) throw new ErrorPedido('producto_inexistente', it.producto_id);

  const t = ahora();
  const lote = [
    db.prepare('INSERT INTO pedidos (id, jornada_id, mesa, dispositivo, origen, creado_en, numero) VALUES (?,?,?,?,?,?,?)')
      .bind(id, jornada.id, mesa, dispositivo, origen, t, numero),
    db.prepare('INSERT OR IGNORE INTO cuentas (jornada_id, mesa) VALUES (?,?)').bind(jornada.id, mesa),
  ];
  for (const it of items) {
    const p = porId.get(it.producto_id);
    // Guardia: si no hay disponibilidad, ok queda NULL y TODO el lote se revierte.
    lote.push(
      db.prepare(
        `INSERT INTO guardia (ok) SELECT CASE WHEN activo = 1 AND (
            control = 'ninguno'
         OR (modo = 'manual' AND disponible = 1)
         OR (control = 'hayno' AND disponible = 1)
         OR (control = 'cantidad' AND modo = 'auto' AND stock >= ?)
         ) THEN 1 END FROM productos WHERE id = ?`,
      ).bind(it.cantidad, p.id),
      db.prepare(
        `INSERT INTO movimientos_stock (producto_id, delta, motivo, pedido_id, creado_en)
         SELECT id, ?, 'pedido', ?, ? FROM productos WHERE id = ? AND control = 'cantidad' AND modo = 'auto'`,
      ).bind(-it.cantidad, id, t, p.id),
      db.prepare(
        `UPDATE productos SET stock = stock - ? WHERE id = ? AND control = 'cantidad' AND modo = 'auto'`,
      ).bind(it.cantidad, p.id),
      // El precio sale de la base, nunca del cliente.
      db.prepare('INSERT INTO renglones (pedido_id, producto_id, nombre, precio, cantidad) VALUES (?,?,?,?,?)')
        .bind(id, p.id, p.nombre, p.precio, it.cantidad),
    );
  }

  try {
    await db.batch(lote);
  } catch (e) {
    // Carrera: otro envío del mismo id ganó, o se acabó el stock justo ahora.
    const ya = await obtenerPedido(db, id);
    if (ya) return { duplicado: true, pedido: ya };
    const faltan = await sinDisponibilidad(db, items);
    if (faltan.length) throw new ErrorPedido('sin_stock', faltan);
    throw e;
  }
  return { duplicado: false, pedido: await obtenerPedido(db, id) };
}

async function sinDisponibilidad(db, items) {
  const faltan = [];
  for (const it of items) {
    const p = await db.prepare('SELECT * FROM productos WHERE id = ?').bind(it.producto_id).first();
    const v = vistaProducto(p);
    if (!v.disponible || (v.quedan !== null && v.quedan < it.cantidad))
      faltan.push({ producto_id: p.id, nombre: p.nombre, quedan: v.quedan ?? 0 });
  }
  return faltan;
}

// ---------- Leer pedidos ----------

export async function obtenerPedido(db, id) {
  const p = await db.prepare('SELECT * FROM pedidos WHERE id = ?').bind(id).first();
  if (!p) return null;
  const { results } = await db.prepare('SELECT * FROM renglones WHERE pedido_id = ? ORDER BY id').bind(id).all();
  return conEstado(p, results);
}

export function conEstado(p, renglones) {
  const total = renglones.reduce((s, r) => s + r.cantidad, 0);
  const entregadas = renglones.reduce((s, r) => s + r.entregadas, 0);
  let estado = 'recibido';
  if (p.anulado_en) estado = 'anulado';
  else if (entregadas === total) estado = 'servido';
  else if (entregadas > 0) estado = 'parcial';
  return { ...p, estado, renglones };
}

export async function pedidosDeJornada(db, jornadaId) {
  const { results: ps } = await db
    .prepare('SELECT * FROM pedidos WHERE jornada_id = ? ORDER BY creado_en').bind(jornadaId).all();
  const { results: rs } = await db
    .prepare('SELECT r.* FROM renglones r JOIN pedidos p ON p.id = r.pedido_id WHERE p.jornada_id = ? ORDER BY r.id')
    .bind(jornadaId).all();
  return ps.map((p) => conEstado(p, rs.filter((r) => r.pedido_id === p.id)));
}

// ---------- Entregas ----------

/** Fija cuántas unidades del renglón están entregadas (valor absoluto: repetirlo no duplica). */
export async function fijarEntregadas(db, renglonId, n) {
  if (!Number.isInteger(n) || n < 0) throw new ErrorPedido('cantidad_invalida');
  const r = await db
    .prepare(`UPDATE renglones SET entregadas = ? WHERE id = ? AND ? <= cantidad
              AND pedido_id IN (SELECT id FROM pedidos WHERE anulado_en IS NULL)`)
    .bind(n, renglonId, n).run();
  if (!r.meta.changes) throw new ErrorPedido('no_se_pudo');
}

/** Entrega todo lo pendiente del pedido. */
export async function entregarTodo(db, pedidoId) {
  await db.prepare(
    `UPDATE renglones SET entregadas = cantidad WHERE pedido_id = ?
     AND pedido_id IN (SELECT id FROM pedidos WHERE anulado_en IS NULL)`).bind(pedidoId).run();
}

/** Anula el pedido: devuelve al stock lo que no se entregó. Repetirlo no devuelve dos veces. */
export async function anularPedido(db, pedidoId) {
  const t = ahora();
  await db.batch([
    db.prepare(
      `INSERT INTO movimientos_stock (producto_id, delta, motivo, pedido_id, creado_en)
       SELECT r.producto_id, SUM(r.cantidad - r.entregadas), 'anulacion', ?, ?
       FROM renglones r JOIN productos pr ON pr.id = r.producto_id
       WHERE r.pedido_id = ? AND pr.control = 'cantidad' AND pr.modo = 'auto'
         AND EXISTS (SELECT 1 FROM pedidos WHERE id = ? AND anulado_en IS NULL)
       GROUP BY r.producto_id HAVING SUM(r.cantidad - r.entregadas) > 0`,
    ).bind(pedidoId, t, pedidoId, pedidoId),
    db.prepare(
      `UPDATE productos SET stock = stock + COALESCE((
         SELECT SUM(r.cantidad - r.entregadas) FROM renglones r WHERE r.pedido_id = ? AND r.producto_id = productos.id), 0)
       WHERE control = 'cantidad' AND modo = 'auto'
         AND EXISTS (SELECT 1 FROM pedidos WHERE id = ? AND anulado_en IS NULL)
         AND id IN (SELECT producto_id FROM renglones WHERE pedido_id = ?)`,
    ).bind(pedidoId, pedidoId, pedidoId),
    db.prepare('UPDATE pedidos SET anulado_en = ? WHERE id = ? AND anulado_en IS NULL').bind(t, pedidoId),
  ]);
}

// ---------- Cuentas ----------

/** La cuenta suma SOLO lo entregado. Lo pendiente se informa aparte y no se cobra. */
export async function cuentaDeMesa(db, jornadaId, mesa) {
  const { results } = await db
    .prepare(`SELECT r.nombre, r.precio, SUM(r.entregadas) AS entregadas, SUM(r.cantidad - r.entregadas) AS pendientes,
                     SUM(CASE WHEN p.anulado_en IS NULL THEN r.cantidad ELSE r.entregadas END) AS cobrar
              FROM renglones r JOIN pedidos p ON p.id = r.pedido_id
              WHERE p.jornada_id = ? AND p.mesa = ? AND (p.anulado_en IS NULL OR r.entregadas > 0)
              GROUP BY r.producto_id, r.precio ORDER BY r.nombre`)
    .bind(jornadaId, mesa).all();
  const lineas = results.map((l) => ({
    ...l,
    pendientes: 0 + l.pendientes,
  }));
  // Las unidades pendientes de pedidos anulados no cuentan como pendientes.
  const { results: pend } = await db
    .prepare(`SELECT COALESCE(SUM(r.cantidad - r.entregadas),0) AS n FROM renglones r JOIN pedidos p ON p.id = r.pedido_id
              WHERE p.jornada_id = ? AND p.mesa = ? AND p.anulado_en IS NULL`).bind(jornadaId, mesa).all();
  const total = lineas.reduce((s, l) => s + l.cobrar * l.precio, 0);
  const c = await db.prepare('SELECT * FROM cuentas WHERE jornada_id = ? AND mesa = ?').bind(jornadaId, mesa).first();
  const pagado = c?.pagado ?? 0;
  const saldo = Math.max(0, total - pagado);
  const pagadaTodo = pagado > 0 && saldo === 0;
  return { mesa, lineas, total, pagado, saldo, pendientes: pend[0].n, pagada_en: pagadaTodo ? c.pagada_en : null, medio: c?.medio ?? null, aviso_transf: c?.aviso_transf ?? null };
}

export async function pagarCuenta(db, jornadaId, mesa, medio) {
  // "Pagó" = pagó todo lo pedido hasta este momento. Si después pide más, queda saldo por cobrar.
  const actual = await cuentaDeMesa(db, jornadaId, mesa);
  await db.prepare(
    `INSERT INTO cuentas (jornada_id, mesa, pagada_en, medio, pagado) VALUES (?,?,?,?,?)
     ON CONFLICT (jornada_id, mesa) DO UPDATE SET pagada_en = excluded.pagada_en,
       medio = excluded.medio, pagado = excluded.pagado, aviso_transf = NULL`).bind(jornadaId, mesa, ahora(), medio ?? null, actual.total).run();
  const delta = actual.total - actual.pagado;
  if (delta > 0) { // registro del pago (para el resumen y el control de transferencias)
    try {
      await db.prepare('INSERT INTO pagos (jornada_id, mesa, monto, medio, creado_en) VALUES (?,?,?,?,?)')
        .bind(jornadaId, mesa, delta, medio ?? null, ahora()).run();
    } catch (e) { console.error('pagos', e); }
  }
  return cuentaDeMesa(db, jornadaId, mesa);
}

// ---------- Stock (panel) ----------

/** Carga/ajuste de stock: fija el valor y deja registro de la diferencia. */
export async function fijarStock(db, productoId, nuevo, motivo = 'ajuste') {
  if (!Number.isInteger(nuevo) || nuevo < 0) throw new ErrorPedido('cantidad_invalida');
  const p = await db.prepare('SELECT stock FROM productos WHERE id = ?').bind(productoId).first();
  if (!p) throw new ErrorPedido('producto_inexistente');
  await db.batch([
    db.prepare('INSERT INTO movimientos_stock (producto_id, delta, motivo, creado_en) VALUES (?,?,?,?)')
      .bind(productoId, nuevo - p.stock, motivo, ahora()),
    db.prepare('UPDATE productos SET stock = ? WHERE id = ?').bind(nuevo, productoId),
  ]);
}
