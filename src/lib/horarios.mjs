/**
 * Los horarios de una noche de show, en UN solo lugar.
 *
 * Son cuatro horas distintas y cada una significa otra cosa. No se mezclan:
 *   - apertura        → abre la sala (show − 30 min)
 *   - show            → hora anunciada de la función. NO es la hora exacta en
 *                       que arranca el show: la noche incluye tomar y picar
 *                       algo, y el show arranca cuando la gente está atendida,
 *                       después del cierre de puertas. Dura de 1 h a 1 h 30.
 *   - vencenReservas  → vencen las reservas: la mesa reservada pasa a otra
 *                       persona, pero la puerta sigue abierta (show + 15 min)
 *   - cierrePuertas   → cierre de puertas: ya no se entra más (show + 31 min)
 *
 * Con un show a las 21:30: 21:00 / 21:30 / 21:45 / 22:01. Si una función
 * especial tiene otra hora (por ejemplo 21:00), todo se corre igual.
 * Nunca escribir estas horas a mano en una plantilla: usar estas funciones.
 */

export const HORA_SHOW = '21:30';

function sumar(hhmm, min) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  if (!m) return null;
  const t = (+m[1] * 60 + +m[2] + min + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export function horariosNoche(horaShow = HORA_SHOW) {
  const show = sumar(horaShow, 0) ? sumar(horaShow, 0) : HORA_SHOW;
  return {
    apertura: sumar(show, -30),
    show,
    vencenReservas: sumar(show, 15),
    cierrePuertas: sumar(show, 31),
  };
}

/** Frase corta para avisos: "las reservas vencen 21:45 y el cierre de puertas es 22:01: después no se entra". */
export function fraseReservasYPuertas(horaShow = HORA_SHOW) {
  const h = horariosNoche(horaShow);
  return `te guardamos la reserva hasta las ${h.vencenReservas} y a las ${h.cierrePuertas} cerramos la puerta: después ya no se entra`;
}

/** Frase completa, para FAQ y textos para buscadores e IA. */
export function fraseHorarios(horaShow = HORA_SHOW) {
  const h = horariosNoche(horaShow);
  return `La función está anunciada a las ${h.show}. La sala abre a las ${h.apertura}: llegás, pedís algo para tomar o picar y te acomodás. Si reservaste, te guardamos la mesa hasta las ${h.vencenReservas}. A las ${h.cierrePuertas} cerramos la puerta y ya no se entra; cuando todos están atendidos, arranca el show, que dura entre una hora y una hora y media.`;
}

/** El semáforo de la noche (mismo componente en todas las páginas). */
export function semaforoHTML(horaShow = HORA_SHOW, aria = 'Horarios de la noche') {
  const h = horariosNoche(horaShow);
  const fila = (color, hora, label) => `
        <div class="semaforo__row semaforo__row--${color}">
          <span class="semaforo__dot" aria-hidden="true"></span>
          <span class="semaforo__hora">${hora}</span>
          <span class="semaforo__label">${label}</span>
        </div>`;
  return `<div class="semaforo" aria-label="${aria}">${
    fila('verde', h.apertura, 'Abrimos — vení tempranito')}${
    fila('amarillo', h.show, 'Bien, justito')}${
    fila('naranja', h.vencenReservas, 'Vencen las reservas')}${
    fila('rojo', h.cierrePuertas, 'No se entra más')}
      </div>`;
}
