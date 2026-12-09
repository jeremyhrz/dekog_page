/**
 * API de conversiones de Meta (la «API» del píxel). POST /meta lo llama la web (public/meta.js): cada evento que el
 * píxel manda desde el navegador llega también aquí con el MISMO id, y Meta lo cuenta una sola vez (deduplica por
 * nombre + id). Desde el servidor el aviso llega aunque el navegador lo tape (bloqueadores, Safari, iPhone).
 *
 *   Variable:  META_PIXEL_ID (wrangler.toml; no es secreto, también está en la web)
 *   Secreto:   META_CAPI_TOKEN   → npx wrangler secret put META_CAPI_TOKEN --config asistente/wrangler.toml
 *   Opcional:  META_TEST_CODE (los eventos van a «Probar eventos» del Administrador de eventos y no cuentan),
 *              META_API_VERSION (por defecto la de WhatsApp, v25.0), META_API_BASE (pruebas).
 *
 * Sin token no hace nada (y la web sigue igual). Solo acepta eventos de páginas de dekog.net. El teléfono, el correo,
 * el nombre y la ciudad del cliente salen únicamente cifrados con SHA-256, como pide Meta, y nunca se registran.
 */
import { config } from './config.js';

export const EVENTOS_META = ['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Contact', 'Lead'];
const SITIO = /^https:\/\/(www\.)?dekog\.net(\/|\?|#|$)/;

export const metaConfigurado = () => Boolean(config.META_PIXEL_ID && config.META_CAPI_TOKEN);

const corto = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

/** El teléfono como lo pide Meta: solo dígitos y con el código del país (0414-555-1234 → 584145551234). */
export function telefonoMeta(telefono) {
  let d = String(telefono ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = `58${d.slice(1)}`;
  else if (d.length === 10 && d.startsWith('4')) d = `58${d}`;
  return d.length >= 8 && d.length <= 15 ? d : '';
}

/** Minúsculas, sin acentos, sin espacios ni signos: como Meta normaliza nombres y ciudades antes de cifrarlos. */
const normalizar = (t) => corto(t, 80).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zñ]/g, '');

async function sha256(texto) {
  const huella = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(huella)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Los datos del cliente (si los dejó en un formulario), ya cifrados. */
async function datosDelCliente(usuario) {
  const u = usuario && typeof usuario === 'object' ? usuario : {};
  const datos = {};
  const ph = telefonoMeta(corto(u.telefono, 30));
  if (ph) datos.ph = [await sha256(ph)];
  const em = corto(u.email, 120).toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) datos.em = [await sha256(em)];
  const palabras = corto(u.nombre, 80).split(/\s+/).filter(Boolean);
  const fn = normalizar(palabras[0] ?? '');
  if (fn) datos.fn = [await sha256(fn)];
  const ln = palabras.length > 1 ? normalizar(palabras[palabras.length - 1]) : '';
  if (ln) datos.ln = [await sha256(ln)];
  const ct = normalizar(u.ciudad);
  if (ct) datos.ct = [await sha256(ct)];
  if (datos.ph || datos.em) datos.country = [await sha256('ve')];
  return datos;
}

function datosDelEvento(d) {
  const datos = d && typeof d === 'object' ? d : {};
  const custom = {};
  const nombre = corto(datos.content_name, 120);
  if (nombre) custom.content_name = nombre;
  const categoria = corto(datos.content_category, 60);
  if (categoria) custom.content_category = categoria;
  if (Array.isArray(datos.content_ids)) {
    const ids = datos.content_ids
      .filter((x) => (typeof x === 'string' && x) || Number.isFinite(x))
      .slice(0, 20)
      .map((x) => String(x).slice(0, 40));
    if (ids.length) {
      custom.content_ids = ids;
      custom.content_type = 'product';
    }
  }
  const valor = Number(datos.value);
  if (Number.isFinite(valor) && valor > 0 && valor < 1e6) {
    custom.value = Math.round(valor * 100) / 100;
    custom.currency = 'USD'; // los precios de Dekog van en REF (dólares)
  }
  const piezas = Number(datos.num_items);
  if (Number.isInteger(piezas) && piezas > 0 && piezas < 1000) custom.num_items = piezas;
  return custom;
}

/**
 * El evento tal como lo recibe Meta, o null si no vale (nombre desconocido, id raro, página que no es dekog.net o sin
 * la IP y el navegador del cliente, que Meta exige en los eventos de una web).
 */
export async function armarEvento(cuerpo, { ip, agente, ahora = Date.now() } = {}) {
  const nombre = cuerpo?.evento;
  if (!EVENTOS_META.includes(nombre)) return null;
  const id = corto(cuerpo?.id, 64);
  if (!/^[\w-]{6,64}$/.test(id)) return null;
  const url = corto(cuerpo?.url, 800);
  if (!SITIO.test(url)) return null;
  if (!ip || !agente) return null;

  const user_data = { client_ip_address: ip, client_user_agent: String(agente).slice(0, 400) };
  const fbp = corto(cuerpo?.fbp, 120);
  if (/^fb\.\d\.\d+\.\d+$/.test(fbp)) user_data.fbp = fbp;
  const fbc = corto(cuerpo?.fbc, 600);
  if (/^fb\.\d\.\d+\.[\w-]+$/.test(fbc)) user_data.fbc = fbc;
  Object.assign(user_data, await datosDelCliente(cuerpo?.usuario));

  const custom_data = datosDelEvento(cuerpo?.datos);
  return {
    event_name: nombre,
    event_time: Math.floor(ahora / 1000),
    event_id: id,
    action_source: 'website',
    event_source_url: url,
    user_data,
    ...(Object.keys(custom_data).length ? { custom_data } : {}),
  };
}

/** Manda los eventos a Meta. true si los recibió. El token va en el cuerpo, nunca en la dirección. */
export async function enviarAMeta(eventos) {
  if (!metaConfigurado() || !eventos.length) return false;
  const base = config.META_API_BASE || 'https://graph.facebook.com';
  const version = config.META_API_VERSION || config.WA_API_VERSION || 'v25.0';
  try {
    const r = await fetch(`${base}/${version}/${config.META_PIXEL_ID}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: eventos,
        access_token: config.META_CAPI_TOKEN,
        ...(config.META_TEST_CODE ? { test_event_code: config.META_TEST_CODE } : {}),
      }),
    });
    if (r.ok) return true;
    const j = await r.json().catch(() => ({}));
    // Solo el código y el mensaje de Meta: nunca los datos del evento ni el token.
    console.warn('Meta no recibió el evento:', r.status, j?.error?.code ?? '', j?.error?.message ?? '');
  } catch (e) {
    console.warn('No pude avisar a Meta:', e?.name ?? 'error', e?.message ?? '');
  }
  return false;
}

// Freno por IP: una visita normal manda unos pocos eventos por minuto.
const TOPE_POR_MINUTO = 40;
const vistos = new Map();
function excedeLimite(ip) {
  const minuto = Math.floor(Date.now() / 60000);
  const clave = `${ip}|${minuto}`;
  const n = (vistos.get(clave) ?? 0) + 1;
  vistos.set(clave, n);
  if (vistos.size > 5000) {
    for (const k of vistos.keys()) if (!k.endsWith(`|${minuto}`)) vistos.delete(k);
  }
  return n > TOPE_POR_MINUTO;
}

/** POST /meta: valida y responde al momento; el envío a Meta sigue en segundo plano (ctx.waitUntil). */
export async function atenderEventoMeta(cuerpo, ip, _env, { agente, ctx } = {}) {
  if (!metaConfigurado()) return { status: 200, datos: { ok: false } };
  if (excedeLimite(ip || '?')) return { status: 429, datos: { error: 'Demasiados eventos' } };
  const evento = await armarEvento(cuerpo, { ip, agente });
  if (!evento) return { status: 400, datos: { error: 'Evento inválido' } };
  const envio = enviarAMeta([evento]);
  if (ctx?.waitUntil) ctx.waitUntil(envio);
  else await envio;
  return { status: 200, datos: { ok: true } };
}
