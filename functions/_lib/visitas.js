/**
 * Medición propia: totales por día en D1, sin cookies ni datos personales.
 * La usan /api/visita (anota) y /cocina/visitas (muestra).
 */

const TIPOS = new Set(['vista', 'visita', 'reserva', 'whatsapp', 'curso']);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|python|curl|wget/i;
const PAGINA = /^\/(?:(?:reservas|cursos|intensivo|stand-up-la-plata|que-hacer-en-la-plata-de-noche|show-para-grupos|funciones-anteriores|carta|carta-nueva)\/(?:jueves\/|viernes\/)?|reservas\/\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,80}\/)?$/;

/** Sólo páginas con forma conocida: nadie puede llenar la base inventando rutas. */
export function normalizarPagina(p) {
  let s = String(p || '').slice(0, 140).toLowerCase().replace(/index\.html$/, '');
  if (!s.endsWith('/')) s += '/';
  return PAGINA.test(s) ? s : 'otra';
}

/** De dónde vino. `ref` = host del referente; el resto sale de la URL de llegada. */
export function clasificarOrigen({ ref = '', src = '', med = '', fb = 0, gc = 0 } = {}) {
  const s = String(src).toLowerCase();
  const m = String(med).toLowerCase();
  const h = String(ref).toLowerCase().replace(/^www\./, '');
  const es = (...ds) => ds.some((d) => h === d || h.endsWith('.' + d));
  const ia = /chatgpt|openai|perplexity|gemini|copilot|claude/;

  if (ia.test(s) || es('chatgpt.com', 'openai.com', 'perplexity.ai', 'gemini.google.com', 'copilot.microsoft.com', 'claude.ai')) return 'ia';
  const pago = /paid|cpc|cpm|ppc|retargeting|ads?$|anuncio|pauta/.test(m);
  const meta = /^(ig|fb|an|msg|meta|facebook|instagram)/.test(s);
  if (meta && pago) return 'avisos-meta';
  if (gc || (s === 'google' && pago)) return 'avisos-google';
  if (meta || fb || es('instagram.com', 'facebook.com', 'threads.net', 'threads.com')) return 'instagram-facebook';
  if (es('nochesdestandup.com.ar', 'aprendestandup.com.ar', 'movete.info')) return 'mis-webs';
  if (/(^|\.)google\.[a-z.]+$/.test(h) || h === 'com.google.android.googlequicksearchbox') return 'google';
  if (es('bing.com', 'duckduckgo.com', 'yahoo.com', 'ecosia.org', 'search.brave.com')) return 'otros-buscadores';
  if (h || s) return 'otras-webs';
  return 'directo';
}

export function diaAR(d = new Date()) {
  return new Date(d.getTime() - 3 * 3600 * 1000).toISOString().slice(0, 10);
}

export function esBot(ua) { return !ua || BOT.test(ua); }

/** Anota un hecho. Una visita nueva suma también su página vista. */
export async function anotar(db, datos, pais, ahora = new Date()) {
  const tipo = String(datos.t || '');
  if (!TIPOS.has(tipo)) return false;
  const fila = [normalizarPagina(datos.p), clasificarOrigen(datos), pais === 'AR' ? 'AR' : 'otro'];
  const q = db.prepare(`INSERT INTO conteo (dia, tipo, pagina, origen, pais, n) VALUES (?, ?, ?, ?, ?, 1)
    ON CONFLICT (dia, tipo, pagina, origen, pais) DO UPDATE SET n = n + 1`);
  const tipos = tipo === 'visita' ? ['visita', 'vista'] : [tipo];
  await db.batch(tipos.map((t) => q.bind(diaAR(ahora), t, ...fila)));
  return true;
}

/** Totales de los últimos `dias` contra los `dias` anteriores (hasta ayer, días completos). */
export async function resumen(db, dias, ahora = new Date()) {
  const menos = (k) => diaAR(new Date(ahora.getTime() - k * 86400000));
  const hasta = menos(1); const desde = menos(dias); const antes = menos(dias * 2);
  const grupo = async (col, tipo) => (await db.prepare(
    `SELECT ${col} AS clave, SUM(CASE WHEN dia >= ?1 THEN n ELSE 0 END) AS ahora,
            SUM(CASE WHEN dia < ?1 THEN n ELSE 0 END) AS antes
     FROM conteo WHERE dia >= ?2 AND dia <= ?3 AND (?4 = '' OR tipo = ?4)
     GROUP BY ${col} ORDER BY ahora DESC, antes DESC LIMIT 15`,
  ).bind(desde, antes, hasta, tipo).all()).results;
  const [tipos, origenes, paginas, paises] = await Promise.all([
    grupo('tipo', ''), grupo('origen', 'visita'), grupo('pagina', 'vista'), grupo('pais', 'visita')]);
  const hoy = await db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM conteo WHERE dia = ? AND tipo = 'visita'").bind(diaAR(ahora)).first();
  const primero = await db.prepare('SELECT MIN(dia) AS dia FROM conteo').first();
  return { desde, hasta, antes, hoy: hoy.n, primero: primero.dia, tipos, origenes, paginas, paises };
}
