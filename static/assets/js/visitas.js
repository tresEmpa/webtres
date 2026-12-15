/* Medición propia de Tres Empanadas: sin cookies, sin datos personales, sin terceros.
   sessionStorage sólo recuerda, mientras la pestaña está abierta, de dónde vino. */
(function () {
  if (navigator.webdriver) return;
  var origen, nueva = false;
  try { origen = JSON.parse(sessionStorage.getItem('tep:origen') || 'null'); } catch (e) {}
  if (!origen) {
    nueva = true;
    var q = new URLSearchParams(location.search), ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (ref === location.hostname) { ref = ''; nueva = false; }
    origen = { ref: ref.slice(0, 100), src: (q.get('utm_source') || '').slice(0, 40), med: (q.get('utm_medium') || '').slice(0, 40),
               fb: q.has('fbclid') ? 1 : 0, gc: q.has('gclid') || q.has('gbraid') || q.has('wbraid') ? 1 : 0 };
    try { sessionStorage.setItem('tep:origen', JSON.stringify(origen)); } catch (e) {}
  }
  function anotar(tipo) {
    try {
      var d = JSON.stringify(Object.assign({ t: tipo, p: location.pathname }, origen));
      if (!(navigator.sendBeacon && navigator.sendBeacon('/api/visita', d)))
        fetch('/api/visita', { method: 'POST', body: d, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  window.TEP_ANOTAR = anotar;
  anotar(nueva ? 'visita' : 'vista');
  // Cualquier enlace a WhatsApp, en cualquier página.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (a) anotar('whatsapp');
  });
})();
