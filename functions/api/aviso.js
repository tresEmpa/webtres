import { normMesa, cuentaDeMesa, pagarCuenta } from '../_pedidos/core.js';
import { json, errorJson } from '../_pedidos/http.js';

/**
 * "Ya transferí": el cliente declara el pago y la cuenta queda saldada hasta lo pedido en este momento
 * (riesgo aceptado: no se verifica la transferencia). Solo puede hacerlo un celular que hizo pedidos con ese nombre.
 */
export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const mesa = normMesa(b.mesa);
    const dispositivo = typeof b.dispositivo === 'string' ? b.dispositivo.slice(0, 64) : '';
    if (!mesa || !dispositivo) return json({ ok: false, error: 'cerrado' }, 400);
    // La noche de SUS pedidos, aunque la barra ya haya cerrado (mismas 14 horas que recuerda el celular).
    const suyo = await env.DB.prepare(
      'SELECT jornada_id AS id FROM pedidos WHERE mesa = ? AND dispositivo = ? AND creado_en > ? ORDER BY creado_en DESC LIMIT 1',
    ).bind(mesa, dispositivo, new Date(Date.now() - 14 * 3600e3).toISOString()).first();
    if (!suyo) return json({ ok: false, error: 'sin_pedidos' }, 403);
    const antes = await cuentaDeMesa(env.DB, suyo.id, mesa);
    if (antes.saldo > 0) await pagarCuenta(env.DB, suyo.id, mesa, 'transferencia'); // doble toque: no repite
    return json({ ok: true });
  } catch (e) { return errorJson(e); }
}
