import { anotar, esBot } from '../_lib/visitas.js';

/** POST /api/visita — anota una visita. Contesta 204 siempre: medir nunca rompe la página. */
export async function onRequestPost({ request, env, waitUntil }) {
  const listo = new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  try {
    if (!env.VISITAS) return listo;
    if (request.headers.get('Origin') !== new URL(request.url).origin) return listo;
    if (esBot(request.headers.get('User-Agent'))) return listo;
    const texto = await request.text();
    if (texto.length > 1000) return listo;
    const datos = JSON.parse(texto);
    if (!datos || typeof datos !== 'object') return listo;
    const pais = request.cf && request.cf.country;
    waitUntil(anotar(env.VISITAS, datos, pais).catch((e) => console.error('visita', e && e.message)));
  } catch (e) { /* dato roto: se ignora */ }
  return listo;
}
