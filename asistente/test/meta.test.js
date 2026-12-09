// Píxel de Meta + API de conversiones (lib/metaEventos.js, POST /meta del Worker y public/meta.js). Sin red: fetch se
// reemplaza por uno falso que guarda lo que se le habría mandado a Meta.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { config } from '../src/lib/config.js';
import { armarEvento, enviarAMeta, telefonoMeta, metaConfigurado, atenderEventoMeta } from '../src/lib/metaEventos.js';
import worker from '../src/worker.js';

const leer = (ruta) => readFileSync(new URL(`../../${ruta}`, import.meta.url), 'utf8');
const sha = (t) => createHash('sha256').update(t).digest('hex');
const BASE = { evento: 'ViewContent', id: 'viewcontent-abc123', url: 'https://www.dekog.net/' };
const CLIENTE = { ip: '190.1.2.3', agente: 'Mozilla/5.0 (iPhone)' };
const fetchOriginal = globalThis.fetch;

function conMeta() {
  config.META_PIXEL_ID = '1819273525859094';
  config.META_CAPI_TOKEN = 'token-de-prueba';
  delete config.META_TEST_CODE;
}
function fetchFalso(respuesta = { events_received: 1 }, status = 200) {
  const llamadas = [];
  globalThis.fetch = async (url, opciones) => {
    llamadas.push({ url: String(url), cuerpo: JSON.parse(opciones.body) });
    return new Response(JSON.stringify(respuesta), { status, headers: { 'Content-Type': 'application/json' } });
  };
  return llamadas;
}

afterEach(() => {
  globalThis.fetch = fetchOriginal;
  delete config.META_PIXEL_ID;
  delete config.META_CAPI_TOKEN;
  delete config.META_TEST_CODE;
});

test('Meta: el teléfono va con el código de Venezuela y solo dígitos', () => {
  assert.equal(telefonoMeta('0414-555-1234'), '584145551234');
  assert.equal(telefonoMeta('+58 414 555 1234'), '584145551234');
  assert.equal(telefonoMeta('4145551234'), '584145551234');
  assert.equal(telefonoMeta('0058 424 400 6086'), '584244006086');
  assert.equal(telefonoMeta('123'), '');
});

test('Meta: arma el evento con la IP, el navegador, las galletas y los datos del producto', async () => {
  const e = await armarEvento({
    ...BASE,
    fbp: 'fb.1.1765000000000.123456789',
    fbc: 'fb.1.1765000000000.IwAR3abc_DEF-9',
    datos: { content_ids: [48], content_name: 'Toronto', content_category: 'Camas', value: 405 },
  }, { ...CLIENTE, ahora: 1765300000000 });
  assert.deepEqual(e, {
    event_name: 'ViewContent',
    event_time: 1765300000,
    event_id: 'viewcontent-abc123',
    action_source: 'website',
    event_source_url: 'https://www.dekog.net/',
    user_data: {
      client_ip_address: '190.1.2.3',
      client_user_agent: 'Mozilla/5.0 (iPhone)',
      fbp: 'fb.1.1765000000000.123456789',
      fbc: 'fb.1.1765000000000.IwAR3abc_DEF-9',
    },
    custom_data: {
      content_name: 'Toronto', content_category: 'Camas', content_ids: ['48'], content_type: 'product',
      value: 405, currency: 'USD',
    },
  });
});

test('Meta: los datos del cliente salen solo cifrados (SHA-256), normalizados como pide Meta', async () => {
  const e = await armarEvento({
    ...BASE, evento: 'Lead',
    usuario: { nombre: '  María José Pérez ', telefono: '0414-555-1234', email: ' Maria@Gmail.com ', ciudad: 'San Diego' },
  }, CLIENTE);
  assert.deepEqual(e.user_data.ph, [sha('584145551234')]);
  assert.deepEqual(e.user_data.em, [sha('maria@gmail.com')]);
  assert.deepEqual(e.user_data.fn, [sha('maria')]);
  assert.deepEqual(e.user_data.ln, [sha('perez')]);
  assert.deepEqual(e.user_data.ct, [sha('sandiego')]);
  assert.deepEqual(e.user_data.country, [sha('ve')]);
  const texto = JSON.stringify(e);
  for (const claro of ['5551234', 'Maria', 'maria@', 'Diego', 'Pérez']) assert.ok(!texto.includes(claro), claro);
});

test('Meta: rechaza lo que no viene de dekog.net, eventos desconocidos, ids raros y pedidos sin IP o navegador', async () => {
  assert.equal(await armarEvento({ ...BASE, url: 'https://dekog-page.vercel.app/' }, CLIENTE), null);
  assert.equal(await armarEvento({ ...BASE, url: 'http://localhost:5173/' }, CLIENTE), null);
  assert.equal(await armarEvento({ ...BASE, url: 'https://www.dekog.net.otro.com/' }, CLIENTE), null);
  assert.equal(await armarEvento({ ...BASE, evento: 'Purchase' }, CLIENTE), null);
  assert.equal(await armarEvento({ ...BASE, id: 'x' }, CLIENTE), null);
  assert.equal(await armarEvento({ ...BASE, id: 'a b<script>' }, CLIENTE), null);
  assert.equal(await armarEvento(BASE, { ip: '', agente: 'x' }), null);
  assert.ok(await armarEvento({ ...BASE, url: 'https://dekog.net/ofertas?fbclid=1' }, CLIENTE));
  assert.equal((await armarEvento({ ...BASE, evento: 'AddToCart', datos: { value: 550 } }, CLIENTE)).custom_data.value, 550);
  // Galletas mal formadas y montos absurdos se descartan sin tumbar el evento.
  const e = await armarEvento({ ...BASE, fbp: 'cualquier cosa', datos: { value: -5, content_ids: 'no' } }, CLIENTE);
  assert.equal(e.user_data.fbp, undefined);
  assert.equal(e.custom_data, undefined);
});

test('Meta: manda a /{píxel}/events con el token en el cuerpo (no en la dirección) y el código de prueba si hay', async () => {
  conMeta();
  config.META_TEST_CODE = 'TEST123';
  const llamadas = fetchFalso();
  const evento = await armarEvento(BASE, CLIENTE);
  assert.equal(await enviarAMeta([evento]), true);
  assert.equal(llamadas.length, 1);
  assert.equal(llamadas[0].url, 'https://graph.facebook.com/v25.0/1819273525859094/events');
  assert.ok(!llamadas[0].url.includes('token'));
  assert.equal(llamadas[0].cuerpo.access_token, 'token-de-prueba');
  assert.equal(llamadas[0].cuerpo.test_event_code, 'TEST123');
  assert.deepEqual(llamadas[0].cuerpo.data, [evento]);
});

test('Meta: sin token no se manda nada; si Meta falla, no lanza', async () => {
  assert.equal(metaConfigurado(), false);
  const llamadas = fetchFalso();
  assert.equal(await enviarAMeta([{ event_name: 'PageView' }]), false);
  assert.deepEqual(await atenderEventoMeta(BASE, CLIENTE.ip, {}, { agente: CLIENTE.agente }), { status: 200, datos: { ok: false } });
  assert.equal(llamadas.length, 0);

  conMeta();
  fetchFalso({ error: { code: 190, message: 'Invalid OAuth access token' } }, 400);
  const avisos = [];
  const warn = console.warn;
  console.warn = (...a) => avisos.push(a.join(' '));
  try {
    assert.equal(await enviarAMeta([await armarEvento(BASE, CLIENTE)]), false);
  } finally {
    console.warn = warn;
  }
  assert.match(avisos.join('\n'), /400 190 Invalid OAuth/);
  assert.ok(!avisos.join('\n').includes('token-de-prueba'));
});

test('Meta: POST /meta del Worker — solo desde dekog.net, responde al momento y el envío sigue en segundo plano', async () => {
  const llamadas = fetchFalso();
  const pendientes = [];
  const ctx = { waitUntil: (p) => pendientes.push(p) };
  const env = { META_PIXEL_ID: '1819273525859094', META_CAPI_TOKEN: 'token-de-prueba' };
  const pedir = (origen, cuerpo) => worker.fetch(new Request('https://dekog-asistente.dekog-web.workers.dev/meta', {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain', 'User-Agent': CLIENTE.agente, 'CF-Connecting-IP': CLIENTE.ip,
      ...(origen ? { Origin: origen } : {}),
    },
    body: JSON.stringify(cuerpo),
  }), env, ctx);

  const ajeno = await pedir('https://otro-sitio.com', BASE);
  assert.equal(ajeno.status, 403);
  const malo = await pedir('https://www.dekog.net', { ...BASE, evento: 'Purchase' });
  assert.equal(malo.status, 400);

  const r = await pedir('https://www.dekog.net', { ...BASE, evento: 'Contact', datos: { content_name: 'Línea 1' } });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://www.dekog.net');
  await Promise.all(pendientes);
  const aMeta = llamadas.filter((l) => l.url.includes('/events'));
  assert.equal(aMeta.length, 1);
  assert.equal(aMeta[0].cuerpo.data[0].event_name, 'Contact');
  assert.equal(aMeta[0].cuerpo.data[0].user_data.client_ip_address, CLIENTE.ip);
  assert.equal(aMeta[0].cuerpo.data[0].custom_data.content_name, 'Línea 1');
});

test('Meta: la web carga el píxel en la portada, /ofertas y /links, y avisa en los puntos que importan', () => {
  const pixel = leer('public/meta.js');
  assert.match(pixel, /fbq\('init', PIXEL\)/);
  assert.match(pixel, /var PIXEL = '1819273525859094'/);
  assert.match(pixel, /dekog\\\.net\$/, 'solo en dekog.net');
  assert.match(pixel, /eventID: id/, 'el mismo id por el píxel y por el servidor');
  assert.match(pixel, /e\.defaultPrevented/, 'los botones que abren el selector no cuentan como Contact');
  // ES5: sin flechas, const/let, plantillas ni ?. (no pasa por Vite).
  const codigo = pixel.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(codigo, /=>|\bconst\b|\blet\b|`|\?\.|\?\?/);
  assert.match(leer('asistente/wrangler.toml'), /META_PIXEL_ID = "1819273525859094"/);

  assert.match(leer('index.html'), /<script src="\/meta\.js" async><\/script>/);
  assert.match(leer('index.html'), /window\.dekogMeta = window\.dekogMeta \|\| function/);
  assert.match(leer('public/ofertas.html'), /<script src="\/meta\.js" async data-pagina="ofertas"><\/script>/);
  assert.match(leer('public/links.html'), /<script src="\/meta\.js" async data-pagina="links"><\/script>/);
  assert.match(leer('src/App.jsx'), /eventoMeta\('PageView'\)/);
  assert.match(leer('src/components/QuickView.jsx'), /eventoMeta\('ViewContent'/);
  assert.match(leer('src/components/Cart.jsx'), /eventoMeta\('InitiateCheckout'/);
  assert.match(leer('src/App.jsx'), /eventoMeta\('AddToCart'/);
  assert.match(leer('src/pages/Contacto.jsx'), /eventoMeta\('Lead'/);
  assert.match(leer('src/components/asistente/AsistentePanel.jsx'), /j\.whatsapp && !j\.emergencia\) leadUnaVez/);
  assert.match(leer('public/privacidad.html'), /Píxel de Meta y publicidad/);
});
