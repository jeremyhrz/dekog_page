/*
 * Píxel de Meta de Dekog (1819273525859094) + API de conversiones. Lo cargan index.html, ofertas.html y links.html.
 *
 * Cada evento sale dos veces con el MISMO id: por el píxel (fbq, en el navegador) y por el Worker del asistente
 * (POST /meta → lib/metaEventos.js, que lo reenvía a Meta con el token). Meta lo cuenta una sola vez, y si el
 * navegador tapa el píxel (bloqueadores, Safari) el del servidor llega igual.
 *
 *   window.dekogMeta(evento, datos, usuario)  → evento: PageView, ViewContent, AddToCart, InitiateCheckout, Contact
 *                                               o Lead.
 *                                               usuario (opcional): { nombre, telefono, email, ciudad } de un
 *                                               formulario; solo viaja al Worker, que lo cifra antes de mandarlo.
 *   Contact: solo, en cada enlace a wa.me que de verdad abre WhatsApp (no en los botones que abren el selector
 *            de línea, que cancelan el clic).
 *   PageView: solo al cargar si la etiqueta lleva data-pagina (las páginas sueltas); la web (React) lo manda en
 *             cada cambio de ruta.
 *
 * Solo en dekog.net: en localhost y en los links de prueba de Vercel no se carga nada ni se manda nada.
 * ES5 a propósito (iPhone viejos): este archivo no pasa por Vite ni por scripts/compatibilidad.mjs.
 */
(function () {
  var w = window, d = document;
  if (w.dekogMeta && w.dekogMeta.listo) return;

  var PIXEL = '1819273525859094';
  var SERVIDOR = 'https://dekog-asistente.dekog-web.workers.dev/meta';
  var activo = /(^|\.)dekog\.net$/.test(location.hostname);
  var guion = d.currentScript;
  var pagina = guion && guion.getAttribute('data-pagina');
  var cola = w.dekogMetaQ || [];

  if (activo) {
    /* El código base de Meta, tal cual. */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
      n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(w, d, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    w.fbq('init', PIXEL);
  }

  function nuevoId(evento) {
    return evento.toLowerCase() + '-' + new Date().getTime().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function galleta(nombre) {
    var m = d.cookie.match(new RegExp('(?:^|; )' + nombre + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  /* El clic del anuncio (fbclid): Meta lo guarda en la galleta _fbc; si aún no está, se arma igual que Meta. */
  function clicDelAnuncio() {
    var fbc = galleta('_fbc');
    if (fbc) return fbc;
    try {
      var m = /[?&]fbclid=([^&#]+)/.exec(location.search);
      if (m) sessionStorage.setItem('dk-fbc', 'fb.1.' + new Date().getTime() + '.' + m[1]);
      return sessionStorage.getItem('dk-fbc') || '';
    } catch (e) {
      return '';
    }
  }

  function alServidor(cuerpo, reintento) {
    if (typeof fetch !== 'function') return;
    cuerpo.fbp = galleta('_fbp');
    cuerpo.fbc = clicDelAnuncio();
    /* La galleta _fbp la pone el píxel al cargar: en la primera visita se espera un momento por ella. */
    if (!cuerpo.fbp && !reintento && cuerpo.evento === 'PageView') {
      setTimeout(function () { alServidor(cuerpo, true); }, 1500);
      return;
    }
    try {
      fetch(SERVIDOR, {
        method: 'POST',
        /* text/plain: sin consulta previa de CORS (el Worker lee el JSON igual). */
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(cuerpo),
        keepalive: true,
        credentials: 'omit'
      })['catch'](function () {});
    } catch (e) { /* nunca rompe la página */ }
  }

  function dekogMeta(evento, datos, usuario) {
    var id = nuevoId(evento);
    if (!activo) return id;
    try { w.fbq('track', evento, datos || {}, { eventID: id }); } catch (e) { /* nunca rompe la página */ }
    var cuerpo = { evento: evento, id: id, url: location.href, datos: datos || {} };
    if (usuario) cuerpo.usuario = usuario;
    alServidor(cuerpo, false);
    return id;
  }
  dekogMeta.listo = true;
  w.dekogMeta = dekogMeta;

  /* Lo que la web pidió antes de que cargara este archivo (ver el stub de index.html). */
  for (var i = 0; i < cola.length; i++) dekogMeta.apply(null, cola[i]);
  w.dekogMetaQ = [];

  var LINEAS = { '584145847791': 'Línea 1', '584244006086': 'Línea 2', '584124423350': 'Asistente de WhatsApp' };
  /* En captura (antes que nadie): el selector de línea frena el clic (stopPropagation) y no llegaría al documento. Se
     mira cuando el clic ya terminó si alguien lo canceló: los botones que solo abren el selector lo cancelan. */
  d.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me/"]') : null;
    if (!a) return;
    var m = /wa\.me\/(\d+)/.exec(a.getAttribute('href') || '');
    setTimeout(function () {
      if (e.defaultPrevented) return;
      dekogMeta('Contact', {
        content_name: (m && LINEAS[m[1]]) || 'WhatsApp',
        content_category: pagina || 'web'
      });
    }, 0);
  }, true);

  if (pagina) dekogMeta('PageView');
})();
