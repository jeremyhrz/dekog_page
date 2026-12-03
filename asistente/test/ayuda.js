/**
 * Ayudas de las pruebas del asistente (node --test asistente/test/): KV en memoria, un Meta falso dentro
 * del proceso (no sale nada a internet) y avisos firmados como los de Meta. IA: proveedor «prueba».
 */
import { createHmac } from 'node:crypto';
import { configurar } from '../src/lib/config.js';
import { PROMO, promoEnFechas } from '../src/lib/promo.js';

export const SECRETO_WA = 'secreto-wa';
export const SECRETO_IG = 'secreto-ig';

configurar({
  ASISTENTE_PROVEEDOR: 'prueba',
  WA_TOKEN: 'token-wa', WA_APP_SECRET: SECRETO_WA, WA_VERIFY_TOKEN: 'verifica-wa', WA_API_BASE: 'https://meta.falso',
  IG_TOKEN: 'token-ig', IG_APP_SECRET: SECRETO_IG, IG_VERIFY_TOKEN: 'verifica-ig', IG_API_BASE: 'https://ig.falso',
  // Sin el mensaje de la promo (lib/promo.js), para que cada prueba cuente solo sus mensajes; promo.test.js la prende.
  PROMO: 'no',
});

/**
 * Las pruebas de la promo de piezas en stock (la de octubre: sus piezas, copetes y catálogo de ofertas) se saltan cuando
 * la promo vigente no es de ese tipo; las de «sin promo», cuando hay una; las del Black Friday, fuera de sus fechas. Con
 * el motivo a la vista: así quedan listas para la próxima promo.
 */
// Las pruebas escritas con las piezas y los copetes de la promo de octubre (Toronto a REF 330, la Manila King a 455…):
// solo con esa promo. Las de diciembre tienen las suyas (SIN_DICIEMBRE).
export const SIN_PROMO = !(PROMO && PROMO.id === 'stock-2026-10') && 'sin la promo de octubre (lib/promo.js)';
export const SIN_DICIEMBRE = !(PROMO && PROMO.id === 'stock-2026-12' && promoEnFechas(PROMO)) && 'fuera de las ofertas de diciembre (lib/promo.js)';
export const CON_PROMO = Boolean(PROMO) && 'hay una promoción vigente (lib/promo.js)';
export const SIN_BLACK_FRIDAY = !(PROMO && PROMO.tipo === 'black-friday' && promoEnFechas(PROMO)) && 'fuera de las fechas del Black Friday (lib/promo.js)';

/** El texto que mandó el asistente a Instagram, sin el espacio y la marca invisible del final (instagram.js → MARCA). */
export const sinMarca = (texto) => (typeof texto === 'string' ? texto.replace(/ ?\u2063$/, '') : texto);

/**
 * KV en memoria, con lo que el asistente usa de Cloudflare KV: get (texto o json), put (con metadata y vencimiento),
 * delete y list (por prefijo, en orden alfabético, de a `limit` con cursor; cada clave con su metadata si la tiene).
 * `datos` (clave → texto) y `metadatos` (clave → metadata) quedan a la vista de las pruebas.
 */
export function kvEnMemoria() {
  const datos = new Map();
  const metadatos = new Map();
  return {
    datos,
    metadatos,
    async get(clave, tipo) {
      const v = datos.get(clave);
      if (v === undefined) return null;
      return (tipo?.type ?? tipo) === 'json' ? JSON.parse(v) : v;
    },
    async put(clave, valor, { metadata } = {}) {
      datos.set(clave, String(valor));
      if (metadata === undefined) metadatos.delete(clave);
      else metadatos.set(clave, JSON.parse(JSON.stringify(metadata))); // KV la guarda como JSON
    },
    async delete(clave) {
      datos.delete(clave);
      metadatos.delete(clave);
    },
    async list({ prefix = '', cursor, limit = 1000 } = {}) {
      const claves = [...datos.keys()].filter((k) => k.startsWith(prefix)).sort();
      const desde = Number(cursor ?? 0);
      const fin = desde + Math.min(limit, 1000);
      const keys = claves.slice(desde, fin).map((name) => (metadatos.has(name) ? { name, metadata: metadatos.get(name) } : { name }));
      return fin < claves.length ? { keys, list_complete: false, cursor: String(fin) } : { keys, list_complete: true };
    },
  };
}

/** Meta falso: guarda lo que se le envía y responde 200, salvo lo que `rechazar(cuerpo)` diga (si devuelve un número,
 * es el código de error de Meta; si devuelve true, 131009). */
export function metaFalso({ rechazar = () => false } = {}) {
  const enviados = [];
  const fetchFalso = async (url, opciones = {}) => {
    const u = String(url);
    if (u.includes('dolarapi.com')) {
      return new Response(JSON.stringify({ promedio: 186.4321, moneda: 'EUR', fechaActualizacion: '2026-10-07T12:00:00-04:00' }));
    }
    const cuerpo = opciones.body ? JSON.parse(opciones.body) : null;
    const motivo = cuerpo && rechazar(cuerpo);
    if (motivo) return new Response(JSON.stringify({ error: { code: typeof motivo === 'number' ? motivo : 131009, message: 'rechazado (prueba)' } }), { status: 400 });
    if (cuerpo) enviados.push({ url: u, cuerpo });
    return new Response(JSON.stringify({ messages: [{ id: 'wamid.falso' }], recipient_id: 'x', message_id: 'm', username: 'cliente', name: 'Cliente' }));
  };
  return { enviados, fetchFalso };
}

export function firmar(objeto, secreto) {
  const crudo = JSON.stringify(objeto);
  return { crudo, firma: `sha256=${createHmac('sha256', secreto).update(crudo).digest('hex')}` };
}

let n = 0;
/** Aviso de WhatsApp: `mensaje` es el objeto de messages[] sin from/id/timestamp. */
export function avisoWa(mensaje, telefono = '584140000001') {
  n += 1;
  return { object: 'whatsapp_business_account', entry: [{ id: 'WABA', changes: [{ field: 'messages', value: {
    messaging_product: 'whatsapp', metadata: { display_phone_number: '15550001111', phone_number_id: 'PHONE123' },
    contacts: [{ profile: { name: 'Carla' }, wa_id: telefono }],
    messages: [{ from: telefono, id: `wamid.prueba.${n}`, timestamp: '1790700000', ...mensaje }],
  } }] }] };
}
export const textoWa = (body) => ({ type: 'text', text: { body } });
export const filaWa = (id, title) => ({ type: 'interactive', interactive: { type: 'list_reply', list_reply: { id, title, description: '' } } });

export function avisoIg(message, igsid = 'IGSID1') {
  n += 1;
  return { object: 'instagram', entry: [{ id: 'IGDEKOG', time: 1790700000, messaging: [{
    sender: { id: igsid }, recipient: { id: 'IGDEKOG' }, timestamp: 1790700000, message: { mid: `mid.prueba.${n}`, ...message },
  }] }] };
}

/** Llama al handler del webhook como lo haría el Worker y espera el trabajo en segundo plano (ctx.waitUntil). */
export async function entregar(handler, aviso, secreto, env) {
  const { crudo, firma } = firmar(aviso, secreto);
  const pendientes = [];
  const peticion = new Request('https://asistente.falso/webhook', { method: 'POST', body: crudo, headers: { 'X-Hub-Signature-256': firma } });
  const r = await handler(peticion, env, { waitUntil: (p) => pendientes.push(p) });
  await Promise.all(pendientes);
  return r.status;
}
