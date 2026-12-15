import { jornadaAbierta, jornadaReabrible, pedidosDeJornada } from '../../_pedidos/core.js';
import { json, errorJson, exigirPanel } from '../../_pedidos/http.js';

export async function onRequestGet({ request, env }) {
  const no = await exigirPanel(request, env);
  if (no) return no;
  try {
    const db = env.DB;
    const abierta = await jornadaAbierta(db);
    // Cerrar es dejar de vender: las cuentas de esta noche se siguen viendo y cobrando hasta el corte de las 6.
    const ultima = abierta ? null : await jornadaReabrible(db);
    const j = abierta || ultima;
    const { results: productos } = await db.prepare('SELECT * FROM productos ORDER BY orden, nombre').all();
    let pedidos = [];
    let cuentas = [];
    if (j) {
      pedidos = await pedidosDeJornada(db, j.id);
      const { results: cs } = await db.prepare('SELECT * FROM cuentas WHERE jornada_id = ?').bind(j.id).all();
      const porMesa = new Map();
      for (const p of pedidos) {
        const c = porMesa.get(p.mesa) || { mesa: p.mesa, entregado: 0, pendientes: 0, pagada_en: null, medio: null, aviso_transf: null, pagado: 0, saldo: 0 };
        for (const r of p.renglones) {
          c.entregado += (p.anulado_en ? r.entregadas : r.cantidad) * r.precio;
          if (!p.anulado_en) c.pendientes += r.cantidad - r.entregadas;
        }
        porMesa.set(p.mesa, c);
      }
      for (const c of cs) { const x = porMesa.get(c.mesa); if (x) { x.pagado = c.pagado || 0; x.saldo = Math.max(0, x.entregado - x.pagado); x.pagada_en = x.pagado > 0 && x.saldo === 0 ? c.pagada_en : null; x.medio = c.medio; x.aviso_transf = c.aviso_transf; } }
      for (const x of porMesa.values()) if (!x.pagado) x.saldo = x.entregado;
      cuentas = [...porMesa.values()];
    }
    const { results: jornadas } = await db.prepare('SELECT id, abierta_en, cerrada_en FROM jornadas WHERE cerrada_en IS NOT NULL ORDER BY id DESC LIMIT 30').all();
    let pagos = [];
    if (j) { try { pagos = (await db.prepare('SELECT id, mesa, monto, medio, creado_en FROM pagos WHERE jornada_id = ? ORDER BY id').bind(j.id).all()).results; } catch (e) { pagos = []; } }
    let cartaNueva = false;
    try { const c = await db.prepare("SELECT valor FROM config WHERE clave = 'CARTA_NUEVA'").first(); cartaNueva = !!c && c.valor === '1'; } catch (e) {}
    return json({ ok: true, cartaNueva, jornada: abierta, ultima, jornadas, pagos, productos, pedidos, cuentas, ahora: new Date().toISOString() });
  } catch (e) { return errorJson(e); }
}
