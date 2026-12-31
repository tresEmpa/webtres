/** /show-para-grupos/ — función exclusiva para contingentes.
 *
 *  Pedido de Tres (30/12/2026): ofrecer una función sólo para un grupo, de 15 a
 *  30 personas aproximadas (13 o 32 también entran).
 *
 *  Es un paquete, con precio y día a acordar (Tres, 30/12/2026): no se publica
 *  precio ni se promete un día. Tampoco lleva `offers` en el schema, igual que
 *  las funciones.
 *
 *  No tiene que interferir con la reserva normal de quien llega por buscadores
 *  (Tres, 30/12/2026): el título apunta a "grupos" y "contingentes", no a "stand
 *  up la plata"; arriba hay salida a /reservas/; y no se enlaza desde /reservas/
 *  ni desde las páginas de función.
 */
import { page, GOOGLE } from './layout.mjs';
import { CSS_TURISMO } from './turismo.mjs';

const PATH = '/show-para-grupos/';
const URL = `https://tresempanadas.com.ar${PATH}`;
const WA = 'https://wa.me/5492215247488?text=' + encodeURIComponent(
  'Hola! Quiero consultar por un show exclusivo para un grupo.\n'
  + 'Cantidad de personas: \n'
  + 'Fecha posible: \n'
  + 'De dónde venimos: ');

/** Misma lista para la página y el schema. */
const FAQ = [
  ['¿Para cuántas personas es?',
    'Entre 15 y 30, más o menos. Si son un par menos o un par más, escribinos igual y lo vemos.'],
  ['¿La sala es solo para nosotros?',
    'Sí. Es una función aparte, sin otro público: la sala es para tu grupo.'],
  ['¿Qué días se puede?',
    'El día se acuerda con cada grupo. Decinos cuándo les queda bien y lo vemos.'],
  ['¿Cuánto sale?',
    'Es un paquete para todo el grupo, con precio a acordar. Mandanos los datos por WhatsApp y te pasamos la propuesta.'],
  ['¿Se puede comer y tomar algo?',
    'Sí. Hay empanadas, cervezas artesanales tiradas, latas y opciones sin alcohol. No tenemos menú sin TACC, pero pueden traer su propia comida.'],
  ['¿El show es en español?',
    'Sí, en español y con humor argentino. Si el grupo viene de otro país y entiende bien el español, lo va a disfrutar.'],
  ['¿Pueden ir menores?',
    'No. El humor y el ambiente son para adultos.'],
  ['¿Dónde es?',
    'En Tres Empanadas Comedia, Calle 43 N° 1349, esquina 22, La Plata.'],
];

const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;

const SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(([q, a]) => ({
      '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${URL}#servicio`,
    name: 'Show de stand up exclusivo para grupos',
    serviceType: 'Función privada de stand up',
    description: 'Función de stand up en vivo solo para un grupo o contingente, de 15 a 30 personas aproximadamente, en la sala de Tres Empanadas Comedia. Paquete con precio y día a acordar.',
    url: URL,
    provider: { '@id': 'https://tresempanadas.com.ar/#business' },
    areaServed: { '@type': 'City', name: 'La Plata' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://tresempanadas.com.ar/' },
      { '@type': 'ListItem', position: 2, name: 'Show para grupos', item: URL },
    ],
  },
].map(ld).join('\n');

export function renderGrupos(year) {
  const content = `
${CSS_TURISMO}
<section class="ads-hero">
  <div class="container ads-hero__inner">
    <div class="ads-hero__copy">
      <p class="ads-kicker">Show exclusivo para grupos</p>
      <h1>Una función <span>solo para ustedes.</span></h1>
      <p class="ads-lead">
        ¿Vienen en grupo a La Plata? Les hacemos una noche de stand up en
        exclusiva: la sala, los comediantes y las risas, para tu contingente.
      </p>
      <div class="ads-actions">
        <a class="btn btn-primary" href="${WA}" target="_blank" rel="noopener" data-grupos>Consultar por WhatsApp</a>
        <a class="btn btn-outline" href="/reservas/">¿Son menos? Reservá gratis</a>
      </div>
    </div>

    <figure class="ads-hero__card" aria-label="Tres Empanadas Comedia">
      <img src="/assets/img/logo.png" alt="Tres Empanadas Comedia" width="220" height="220">
      <figcaption>
        <strong>De 15 a 30 personas</strong>
        <span>${GOOGLE.nota} ★ en Google · ${GOOGLE.opiniones.toLowerCase()}</span>
      </figcaption>
    </figure>
  </div>
</section>

<section class="ads-section">
  <div class="container ads-two-col">
    <div>
      <h2>Comedia de cerca, entre los tuyos</h2>
      <p>
        <strong>Tres Empanadas Comedia</strong> es un club de comedia chico e
        independiente en La Plata. En una función exclusiva no hay otro público:
        están ustedes, a dos pasos del escenario.
      </p>
      <p>
        Sirve para un contingente que está de visita, un viaje organizado, un
        congreso, un equipo de trabajo o un grupo de amigos numeroso. Llegan,
        se acomodan, piden algo para tomar y se ríen juntos.
      </p>
      <p>
        ¿Son menos? Vengan a <a href="/reservas/">una función de la cartelera</a>:
        reservar es gratis.
      </p>
    </div>
    <div class="ads-note">
      <h3>En corto</h3>
      <ul>
        <li>La sala entera para tu grupo.</li>
        <li>De 15 a 30 personas, más o menos.</li>
        <li>Stand up en vivo, en español.</li>
        <li>Empanadas y cerveza artesanal.</li>
        <li>Es un paquete: precio y día a acordar.</li>
        <li>Para adultos.</li>
      </ul>
    </div>
  </div>

  <div class="container turismo-fotos">
    <figure>
      <img src="/assets/img/turismo-previa.webp" width="900" height="675" loading="lazy"
           alt="Grupo en una mesa con cervezas tiradas antes del show en Tres Empanadas Comedia, La Plata">
      <figcaption>La previa: algo para tomar, algo para picar.</figcaption>
    </figure>
    <figure>
      <img src="/assets/img/cabecera-2-comediante.webp" width="900" height="450" loading="lazy"
           alt="Comediante haciendo stand up frente al público en el escenario de Tres Empanadas Comedia">
      <figcaption>El escenario, a dos pasos de las mesas.</figcaption>
    </figure>
    <figure>
      <img src="/assets/img/turismo-publico-riendo.webp" width="900" height="441" loading="lazy"
           alt="Público riéndose a carcajadas durante una función de stand up en Tres Empanadas Comedia">
      <figcaption>Y después, a reírse.</figcaption>
    </figure>
  </div>
</section>

<section class="ads-fondo" id="como">
  <div class="container">
    <h2>Cómo se arma</h2>
    <div class="ads-fondo__grid">
      <article>
        <h3>1. Nos escribís</h3>
        <p>Cuántos son, de dónde vienen y qué fecha les queda bien.</p>
      </article>
      <article>
        <h3>2. Lo acordamos</h3>
        <p>Te pasamos la propuesta por WhatsApp y cerramos juntos el día y el precio.</p>
      </article>
      <article>
        <h3>3. Vienen a reírse</h3>
        <p>Los esperamos en 43 y 22 con la sala lista para ustedes.</p>
      </article>
    </div>
  </div>
</section>

<section class="ads-section" id="preguntas">
  <div class="container turismo-faq">
    <h2>Lo que suelen preguntar</h2>
${FAQ.map(([q, a]) => `    <details>
      <summary>${q}</summary>
      <p>${a}</p>
    </details>`).join('\n')}
    <p style="margin-top:1.5rem">
      ¿Todavía están armando el viaje? Mirá
      <a href="/que-hacer-en-la-plata-de-noche/">qué hacer en La Plata de noche</a>.
    </p>
  </div>
</section>

<section class="reservar-cta">
  <div class="reservar-cta__inner">
    <div>
      <h3>¿Cuántos son y cuándo vienen?</h3>
      <p>Con eso ya podemos empezar a armar la noche.</p>
    </div>
    <a href="${WA}" target="_blank" rel="noopener" class="btn btn-primary" data-grupos>Consultar por WhatsApp →</a>
  </div>
</section>
<script>
document.querySelectorAll('[data-grupos]').forEach(function (a) {
  a.addEventListener('click', function () {
    // Contact y no Lead: es una consulta, no una reserva.
    if (window.TEP) TEP.track('Contact', { content_category: 'wsp_grupos' },
                              'contact',  { content_category: 'wsp_grupos' });
  });
});
</script>
`;

  return page({
    title: 'Función privada para grupos y contingentes | Tres Empanadas',
    description: 'Función exclusiva para contingentes y grupos en Tres Empanadas, La Plata: la sala entera, de 15 a 30 personas, en 43 y 22. Precio y día a acordar.',
    url: URL,
    image: 'https://tresempanadas.com.ar/assets/img/interior-publico.jpg',
    bodyClass: 'page-standup-ads page-turismo',
    extraCss: '/assets/css/standup-ads.css',
    extraSchema: SCHEMA,
    currentPath: PATH,
    content,
    year,
  });
}
