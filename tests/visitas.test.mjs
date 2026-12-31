import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Miniflare } from 'miniflare';
import { anotar, clasificarOrigen as o, normalizarPagina as p, resumen, esBot, diaAR } from '../functions/_lib/visitas.js';
import { onRequestPost } from '../functions/api/visita.js';
import { visitasPage } from '../functions/_lib/cocina-ui.js';

let db, mf;
before(async () => {
  mf = new Miniflare({ modules: true, script: 'export default { fetch() { return new Response("") } }', d1Databases: ['DB'] });
  db = await mf.getD1Database('DB');
  const sql = readFileSync(new URL('../migrations-visitas/0001_init.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '');
  await db.prepare(sql.trim().replace(/;$/, '')).run();
});
after(() => mf.dispose());

test('orígenes', () => {
  assert.equal(o({}), 'directo');
  assert.equal(o({ ref: 'www.google.com' }), 'google');
  assert.equal(o({ ref: 'www.google.com.ar' }), 'google');
  assert.equal(o({ ref: 'gemini.google.com' }), 'ia');
  assert.equal(o({ src: 'chatgpt.com' }), 'ia');
  assert.equal(o({ ref: 'l.instagram.com', fb: 1 }), 'instagram-facebook');
  assert.equal(o({ ref: 'm.facebook.com', src: 'ig', med: 'paid_social', fb: 1 }), 'avisos-meta');
  assert.equal(o({ ref: 'aprendestandup.com.ar' }), 'mis-webs');
  assert.equal(o({ ref: 'google.com.estafa.xyz1' }), 'otras-webs');
});
test('páginas y bots', () => {
  assert.equal(p('/'), '/'); assert.equal(p('/reservas'), '/reservas/');
  assert.equal(p('/reservas/2026-12-18-sociedad-platense-de-stand-up/'), '/reservas/2026-12-18-sociedad-platense-de-stand-up/');
  assert.equal(p('/show-para-grupos/'), '/show-para-grupos/');
  assert.equal(p('/inventada/'), 'otra'); assert.equal(p('<script>'), 'otra');
  assert.ok(esBot('Googlebot/2.1')); assert.ok(esBot('')); assert.ok(!esBot('Mozilla/5.0 (iPhone) Instagram 158'));
  assert.equal(diaAR(new Date('2026-12-16T02:00:00Z')), '2026-12-15');
});
test('suma simultánea, resumen y pantalla', async () => {
  const ahora = new Date('2026-12-16T15:00:00Z'); const ayer = new Date('2026-12-15T15:00:00Z');
  await Promise.all(Array.from({ length: 50 }, () => anotar(db, { t: 'visita', p: '/' }, 'AR', ayer)));
  await anotar(db, { t: 'reserva', p: '/reservas/' }, 'AR', ayer);
  await anotar(db, { t: 'visita', p: '/' }, 'US', new Date('2026-12-05T15:00:00Z'));
  assert.equal(await anotar(db, { t: 'inventado', p: '/' }, 'AR', ayer), false);
  const r = await resumen(db, 7, ahora);
  const t = Object.fromEntries(r.tipos.map((x) => [x.clave, x]));
  assert.deepEqual([t.visita.ahora, t.visita.antes, t.vista.ahora, t.reserva.ahora], [50, 1, 50, 1]);
  assert.match(visitasPage({ dias: 7, datos: r }), /Directo o sin dato/);
  assert.match(visitasPage({ dias: 7, datos: null }), /no está conectada/);
});
test('endpoint: cuenta lo propio, ignora lo ajeno y nunca falla', async () => {
  const pedir = async (origin, body, ua = 'Mozilla/5.0 (iPhone)') => {
    const esperas = [];
    const r = await onRequestPost({ request: new Request('https://x.com/api/visita', { method: 'POST', headers: { Origin: origin, 'User-Agent': ua }, body }), env: { VISITAS: db }, waitUntil: (q) => esperas.push(q) });
    await Promise.all(esperas); assert.equal(r.status, 204); return esperas.length;
  };
  const ok = JSON.stringify({ t: 'vista', p: '/cursos/' });
  assert.equal(await pedir('https://x.com', ok), 1);
  assert.equal(await pedir('https://otro.com', ok), 0);
  assert.equal(await pedir('https://x.com', ok, 'Googlebot'), 0);
  assert.equal(await pedir('https://x.com', 'roto{'), 0);
});
