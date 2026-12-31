/** /que-hacer-en-la-plata-de-noche/ — página para quien está de visita.
 *
 *  Dic 2026: apunta a búsquedas de gente que no sabe todavía que quiere ver
 *  stand up ("qué hacer en La Plata de noche", "qué hacer un viernes en La
 *  Plata"), sobre todo visitantes. No compite con /stand-up-la-plata/, que
 *  sigue siendo la dueña de "stand up la plata": acá se enlaza a esa.
 *
 *  Decisiones de Tres: no se vende como "salida económica" (la gorra se
 *  explica, no se promociona como barata) y nada con el municipio.
 */
import { page, GOOGLE } from './layout.mjs';
import { semaforoHTML, horariosNoche, fraseHorarios } from '../lib/horarios.mjs';

const H = horariosNoche();
const URL = 'https://tresempanadas.com.ar/que-hacer-en-la-plata-de-noche/';
const MAPA = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Tres Empanadas Comedia, Calle 43 1349, La Plata, Buenos Aires');
const MAPA_EMBED = 'https://www.google.com/maps?q=' + encodeURIComponent('Tres Empanadas Comedia, Calle 43 1349, La Plata') + '&output=embed';

/** Preguntas de quien viene de afuera. Misma lista para la página y el schema. */
const FAQ = [
  ['¿Qué significa que el show es a la gorra?',
    'Que no hay entrada con precio fijo ni ticketera. Al terminar el show pasamos la gorra y cada uno aporta lo que le pareció que valió. Se puede pagar en efectivo, con tarjeta, QR o transferencia.'],
  ['¿Puedo ir solo?',
    'Claro. Pasa seguido: la sala es chica, hay barra y el clima se arma rápido. También podés venir en pareja, con amigos o con alguien que conociste hace veinte minutos.'],
  ['¿Tengo que consumir algo?',
    'No. Podés venir solo a ver el show. Si querés, hay empanadas, cervezas artesanales tiradas, latas y opciones sin alcohol.'],
  ['¿Cuánto dura el show?',
    `Entre una hora y una hora y media, según cuántos comediantes suban esa noche y cómo se prenda el público. Si tenés que volver a otra ciudad, tenelo en cuenta.`],
  ['¿A qué hora tengo que llegar?',
    fraseHorarios()],
  ['¿Hay que reservar?',
    'Conviene. Reservar es gratis y te guarda la mesa: elegís la función en la web y se confirma por WhatsApp.'],
  ['¿El show es en español?',
    'Sí, en español y con humor argentino: historias cotidianas, la ciudad y algún modismo que te vas a llevar de recuerdo. Si venís de otro país y entendés bien el español, lo vas a disfrutar.'],
  ['¿Pueden ir menores?',
    'No. El humor y el ambiente son para adultos.'],
  ['¿Qué días hay función?',
    'Todos los viernes con la Sociedad Platense de Stand Up y muchos jueves con El Rotativo Platense. Mirá la cartelera para ver las próximas fechas.'],
  ['¿Dónde queda?',
    'En Calle 43 N° 1349, esquina 22, La Plata, provincia de Buenos Aires. Es la fachada violeta con cortinas amarillas.'],
];

const escJson = (s) => JSON.stringify(s);

const SCHEMA = `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
${FAQ.map(([q, a]) => `    {"@type":"Question","name":${escJson(q)},"acceptedAnswer":{"@type":"Answer","text":${escJson(a)}}}`).join(',\n')}
  ]
}
</script>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "${URL}#webpage",
  "url": "${URL}",
  "name": "Qué hacer en La Plata de noche: stand up y humor argentino",
  "inLanguage": "es-AR",
  "about": {"@id": "https://tresempanadas.com.ar/#business"},
  "primaryImageOfPage": "https://tresempanadas.com.ar/assets/img/interior-publico.jpg",
  "breadcrumb": {
    "@type": "BreadcrumbList",
    "itemListElement": [
      {"@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://tresempanadas.com.ar/"},
      {"@type": "ListItem", "position": 2, "name": "Qué hacer en La Plata de noche", "item": "${URL}"}
    ]
  }
}
</script>`;

/** También la usa /show-para-grupos/. */
export const CSS_TURISMO = `<style>
  .turismo-fotos { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin: 1.5rem auto 0; }
  .turismo-fotos figure { margin: 0; }
  .turismo-fotos img { width: 100%; height: 220px; object-fit: cover; border-radius: var(--radius, 8px); display: block; }
  .turismo-fotos figcaption { font-size: .9rem; opacity: .8; margin-top: .4rem; }
  .turismo-faq { max-width: 760px; }
  .turismo-faq details { border-bottom: 1px solid rgba(0,0,0,.12); padding: .9rem 0; }
  .turismo-faq summary { cursor: pointer; font-family: var(--font-display); font-weight: 700; font-size: 1.05rem; }
  .turismo-faq details p { margin: .6rem 0 0; }
  .turismo-mapa { width: 100%; aspect-ratio: 4 / 3; border: 0; border-radius: var(--radius, 8px); }
  .page-turismo .reservar-cta { padding: var(--space-xl, 3rem) 0; background: var(--crema-papel, #F7F0E1); border-top: 1px solid rgba(180,150,100,.18); }
  .page-turismo .reservar-cta__inner { max-width: var(--max-width, 1100px); margin: 0 auto; padding: 0 var(--space-md, 1rem); display: grid; gap: var(--space-md, 1rem); align-items: center; text-align: center; }
  @media (min-width: 768px) { .page-turismo .reservar-cta__inner { grid-template-columns: 1fr auto; text-align: left; } }
  .page-turismo .reservar-cta h3 { font-family: var(--font-display); font-size: 1.25rem; margin-bottom: .375rem; }
  .page-turismo .reservar-cta p { margin: 0; }
  .page-turismo .reservar-cta p em { color: var(--rojo, #B33227); font-weight: 600; }
  .turismo-frase { font-family: var(--font-display); font-size: clamp(1.2rem, 4vw, 1.6rem); text-align: center; margin: 0 auto; max-width: 640px; }
</style>`;

export function renderTurismo(year) {
  const content = `
${CSS_TURISMO}
<section class="ads-hero">
  <div class="container ads-hero__inner">
    <div class="ads-hero__copy">
      <p class="ads-kicker">Stand up en vivo · 43 y 22</p>
      <h1>¿De visita en La Plata? <span>Venite a reír.</span></h1>
      <p class="ads-lead">
        Ya viste la Catedral, caminaste por el Bosque, conociste el Museo y
        probablemente te perdiste en alguna diagonal. Ahora te falta conocer
        cómo nos reímos.
      </p>
      <div class="ads-actions">
        <a class="btn btn-primary" href="/reservas/">Ver próximas funciones y reservar</a>
        <a class="btn btn-outline" href="#donde">Ver dónde queda</a>
      </div>
    </div>

    <figure class="ads-hero__card" aria-label="Tres Empanadas Comedia">
      <img src="/assets/img/logo.png" alt="Tres Empanadas Comedia" width="220" height="220">
      <figcaption>
        <strong>Jueves y viernes · ${H.show}</strong>
        <span>${GOOGLE.nota} ★ en Google · ${GOOGLE.opiniones.toLowerCase()}</span>
      </figcaption>
    </figure>
  </div>
</section>

<section class="ads-strip" aria-label="Datos principales">
  <div class="container ads-strip__grid">
    <div>
      <small>Abre la sala</small>
      <strong>${H.apertura}</strong>
    </div>
    <div>
      <small>Función</small>
      <strong>${H.show}</strong>
    </div>
    <div>
      <small>Dura</small>
      <strong>1 a 1½ h</strong>
    </div>
  </div>
</section>

<div class="mondrian-divider" aria-hidden="true"><div></div><div></div><div></div><div></div><div></div></div>

<section class="ads-section">
  <div class="container ads-two-col">
    <div>
      <h2>Conocé La Plata también por su humor</h2>
      <p>
        <strong>Tres Empanadas Comedia</strong> es un club de comedia chico e
        independiente, en el casco de La Plata, donde podés ver una noche de
        <strong>stand up argentino</strong> en vivo, tomar una cerveza, comer
        unas empanadas y compartir un rato con los platenses.
      </p>
      <p>
        Los shows son en español, con humor de acá: historias cotidianas, la
        ciudad, y algún que otro modismo que te vas a llevar de recuerdo. Los
        comediantes están a dos pasos del público, sin escenario lejano ni
        butacas de teatro grande.
      </p>
      <p>
        Es un plan fuera del circuito turístico de siempre, y funciona igual si
        venís solo, en pareja o con amigos.
      </p>
    </div>
    <div class="ads-note">
      <h3>La noche, en corto</h3>
      <ul>
        <li>Stand up en vivo, en español.</li>
        <li>Sala chica, comediantes de la ciudad.</li>
        <li>Empanadas y cerveza artesanal (si querés).</li>
        <li>El show es a la gorra: aportás al final.</li>
        <li>Reservar es gratis.</li>
      </ul>
    </div>
  </div>

  <div class="container turismo-fotos">
    <figure>
      <img src="/assets/img/lugar-fachada.webp" width="1400" height="876" loading="lazy"
           alt="Fachada violeta de Tres Empanadas Comedia de noche, con el cartel de neón, en 43 y 22, La Plata">
      <figcaption>La fachada violeta de 43 y 22.</figcaption>
    </figure>
    <figure>
      <img src="/assets/img/turismo-previa.webp" width="900" height="675" loading="lazy"
           alt="Amigos en una mesa con cervezas tiradas antes del show en Tres Empanadas Comedia, La Plata">
      <figcaption>La previa: una cerveza, algo para picar y charla.</figcaption>
    </figure>
    <figure>
      <img src="/assets/img/turismo-publico-riendo.webp" width="900" height="441" loading="lazy"
           alt="Público riéndose a carcajadas durante una función de stand up en Tres Empanadas Comedia">
      <figcaption>Y después, a reírse.</figcaption>
    </figure>
    <figure>
      <img src="/assets/img/cabecera-2-comediante.webp" width="900" height="450" loading="lazy"
           alt="Comediante haciendo stand up frente al público en el escenario de Tres Empanadas Comedia">
      <figcaption>El escenario, a dos pasos de las mesas.</figcaption>
    </figure>
  </div>
</section>

<section class="ads-fondo" id="horarios">
  <div class="container">
    <p class="ads-kicker">Antes de venir</p>
    <h2>Horarios de la noche</h2>
    <div class="ads-fondo__grid">
      <article>
        <h3>El semáforo de la noche</h3>
        ${semaforoHTML(H.show, 'Horarios de la noche')}
      </article>
      <article>
        <h3>Sin reloj en mano</h3>
        <p>
          Abrimos a las ${H.apertura} para que llegues, pidas una cerveza o unas
          empanadas y te acomodes: eso también es parte de la noche. Si reservaste,
          te guardamos la mesa hasta las ${H.vencenReservas}. A las ${H.cierrePuertas}
          cerramos la puerta y, con todos atendidos, arranca el show.
        </p>
      </article>
      <article>
        <h3>Qué días</h3>
        <p>
          Todos los viernes, <a href="/reservas/viernes/"><strong>Sociedad Platense de Stand Up</strong></a>.
          Muchos jueves, <a href="/reservas/jueves/"><strong>El Rotativo Platense</strong></a>.
        </p>
        <p><a href="/reservas/">Ver la cartelera completa →</a></p>
      </article>
    </div>
  </div>
</section>

<section class="ads-section">
  <div class="container turismo-faq">
    <p class="ads-kicker">Preguntas de quien viene de afuera</p>
    <h2>Lo que te conviene saber</h2>
${FAQ.map(([q, a]) => `    <details>
      <summary>${q}</summary>
      <p>${a}</p>
    </details>`).join('\n')}
    <p style="margin-top:1.5rem">
      ¿Te interesa más el stand up en sí? Mirá
      <a href="/stand-up-la-plata/">cómo es el stand up en La Plata en Tres Empanadas</a>.
    </p>
    <p id="grupos">
      ¿Son 15 o más, por un viaje, un congreso o una jornada? También hacemos
      <a href="/show-para-grupos/">shows privados para grupos</a>.
    </p>
  </div>
</section>

<section class="ads-location" id="donde">
  <div class="container ads-location__inner">
    <div>
      <p class="ads-kicker">Dónde estamos</p>
      <h2>Calle 43 N° 1349, esquina 22</h2>
      <p>La Plata, provincia de Buenos Aires, Argentina.</p>
      <p>
        Es la <strong>fachada violeta con las cortinas amarillas</strong>:
        no tiene pérdida.
      </p>
      <p><a class="btn btn-outline" href="${MAPA}" target="_blank" rel="noopener">Abrir en Google Maps →</a></p>
    </div>
    <iframe class="turismo-mapa" src="${MAPA_EMBED}" loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            title="Mapa: Tres Empanadas Comedia, 43 y 22, La Plata"></iframe>
  </div>
</section>

<section class="reservar-cta">
  <div class="reservar-cta__inner">
    <div>
      <h3>Una ciudad también se conoce por las cosas que la hacen reír.</h3>
      <p>Reservar es <em>gratis</em> y te asegura la mesa.</p>
    </div>
    <a href="/reservas/" class="btn btn-primary">Ver próximas funciones y reservar →</a>
  </div>
</section>
`;

  return page({
    title: 'Qué hacer en La Plata de noche | Stand up y humor argentino',
    description: '¿De visita en La Plata? Una noche de stand up argentino en vivo en 43 y 22: sala chica, empanadas y cerveza, show a la gorra. Jueves y viernes. Reservá gratis.',
    url: URL,
    image: 'https://tresempanadas.com.ar/assets/img/interior-publico.jpg',
    bodyClass: 'page-standup-ads page-turismo',
    extraCss: '/assets/css/standup-ads.css',
    extraSchema: SCHEMA,
    currentPath: '/que-hacer-en-la-plata-de-noche/',
    content,
    year,
  });
}
