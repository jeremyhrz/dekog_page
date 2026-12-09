// Avisos al píxel de Meta. public/meta.js los manda por el píxel y por la API de conversiones (Worker del asistente),
// con el mismo id para que Meta los cuente una vez. Antes de que cargue, el stub de index.html los guarda en cola.
// Fuera de dekog.net (localhost, links de prueba de Vercel) no sale nada. Nunca rompe la página.

/** evento: PageView, ViewContent, AddToCart, InitiateCheckout, Contact o Lead. usuario: { nombre, telefono, email, ciudad }. */
export function eventoMeta(evento, datos, usuario) {
  try {
    if (typeof window !== 'undefined' && typeof window.dekogMeta === 'function') window.dekogMeta(evento, datos, usuario);
  } catch { /* el píxel nunca rompe la página */ }
}

/** Un solo Lead por conversación (o por clave) en esta pestaña, aunque el cliente llegue a él dos veces. */
export function leadUnaVez(clave, datos, usuario) {
  try {
    const marca = `dk-lead:${clave}`;
    if (sessionStorage.getItem(marca)) return;
    sessionStorage.setItem(marca, '1');
  } catch { /* modo privado: se manda igual */ }
  eventoMeta('Lead', datos, usuario);
}
