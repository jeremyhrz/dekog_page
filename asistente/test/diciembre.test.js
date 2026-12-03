// Ofertas de diciembre 2026 (20 % SOLO en las piezas en stock, del 1 al 31 de diciembre; lib/promo.js).
// Cubre lo que sabe el asistente, el primer mensaje, los montos, la tarjeta de pieza en stock, la página
// dekog.net/ofertas y la integración de la web (portada, cinta, tarjetas, vista rápida y chat). Sin red.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SIN_DICIEMBRE } from './ayuda.js';
import { config } from '../src/lib/config.js';
import {
  PROMO, DICIEMBRE, OFERTAS_DICIEMBRE, promoActiva, promoEnFechas, pideOfertas, textoDeLaPromo,
  ofertasDe, montosDeLaPromo, textoDeStock, hayOfertaEn,
} from '../src/lib/promo.js';
import { montosInventados, tarjeta } from '../src/lib/catalogo.js';
import { sistemaPara } from '../src/lib/prompt.js';
import { politicas } from '../src/lib/conocimiento.js';
import { pensar } from '../src/chat.js';
import { productos } from '../../src/data/productos.js';

const leer = (ruta) => readFileSync(new URL(`../../${ruta}`, import.meta.url));
const existe = (ruta) => existsSync(fileURLToPath(new URL(`../../${ruta}`, import.meta.url)));
const VE = (fecha) => Date.parse(`${fecha}-04:00`);
const TASA = { valor: 100, etiqueta: 'tasa BCV euro', fecha: '02/12/2026' };

test('Diciembre: del 1 al 31 de diciembre (hora de Venezuela), 20 % solo en stock y después se apaga solo', () => {
  assert.equal(promoEnFechas(DICIEMBRE, VE('2026-11-30T23:59:59')), false);
  assert.equal(promoEnFechas(DICIEMBRE, VE('2026-12-01T00:00:00')), true);
  assert.equal(promoEnFechas(DICIEMBRE, VE('2026-12-15T12:00:00')), true);
  assert.equal(promoEnFechas(DICIEMBRE, VE('2026-12-31T23:59:59')), true);
  assert.equal(promoEnFechas(DICIEMBRE, VE('2027-01-01T00:00:00')), false);
  assert.deepEqual(DICIEMBRE.porcentajes, [20]);
  assert.equal(DICIEMBRE.hasta, 20);
  assert.equal(DICIEMBRE.personalizado, undefined);
});

test('Diciembre: con PROMO=no (interruptor del Worker) no hay promo activa', { skip: SIN_DICIEMBRE }, () => {
  config.PROMO = 'no';
  assert.equal(promoActiva(), null);
  delete config.PROMO;
  assert.equal(promoActiva()?.id, 'stock-2026-12');
  config.PROMO = 'no';
});

test('Diciembre: la colección es la del PDF «Mobiliario en stock (18)» (32 camas únicas con su foto)', () => {
  assert.equal(OFERTAS_DICIEMBRE.length, 32);
  for (const o of OFERTAS_DICIEMBRE) {
    assert.ok(o.ahora < o.antes && o.ahora >= o.antes * 0.79 && o.ahora <= o.antes * 0.82, `${o.modelo} ${o.medida}: ${o.antes} → ${o.ahora}`);
    assert.equal(leer(`public${o.foto}`).subarray(8, 12).toString(), 'WEBP', o.foto);
    if (o.id !== null) assert.ok(productos.some((p) => p.id === o.id), `id ${o.id} no existe en productos.js`);
  }
  assert.equal(new Set(OFERTAS_DICIEMBRE.map((o) => o.foto)).size, OFERTAS_DICIEMBRE.length);
});

test('Diciembre: lo que sabe el asistente (20 % en stock, personalizados sin descuento y las 32 camas)', { skip: SIN_DICIEMBRE }, () => {
  assert.equal(PROMO.id, 'stock-2026-12');
  for (const canal of ['web', 'whatsapp', 'instagram']) {
    const s = sistemaPara(canal);
    assert.match(s, /PROMOCIÓN VIGENTE: OFERTAS DE DICIEMBRE/);
    assert.match(s, /20 % de descuento en TODO nuestro mobiliario en stock/);
    assert.match(s, /Los pedidos personalizados[\s\S]*NO tienen descuento/);
    assert.match(s, /LAS PIEZAS EN STOCK \(32 camas/);
    assert.match(s, /\[24\] Hamburgo · Queen · gris 02 en chenille paño: REF 1060 → REF 850 \(ahorra REF 210\)/);
    assert.match(s, /\[40\] Paris · Queen · gris 01 en chenille paño: REF 930 → REF 750 \(ahorra REF 180\)/);
    assert.match(s, /Lyon · King · gris en veteado: REF 755 → REF 605 \(ahorra REF 150\) \(no está en el CATÁLOGO/);
    assert.doesNotMatch(s, /BLACK FRIDAY|15 % off en pedidos personalizados/i);
  }
  assert.ok(politicas.some((p) => /ofertas de diciembre/i.test(p) && /20 %/.test(p) && /sin descuento/.test(p)));
  delete config.PROMO;
  try {
    assert.deepEqual(ofertasDe(40).map((o) => [o.medida, o.antes, o.ahora]), [['Queen', 930, 750]]);
    assert.ok(montosDeLaPromo().includes(210));
  } finally {
    config.PROMO = 'no';
  }
});

test('Diciembre: el primer mensaje anuncia el 20 %, 32 camas, precio mínimo, ahorro máximo y el enlace /ofertas', () => {
  const wa = textoDeStock(DICIEMBRE, { formato: true });
  assert.match(wa, /OFERTAS DE DICIEMBRE · DEKOG/);
  assert.match(wa, /20 % OFF.*camas ya fabricadas/);
  assert.match(wa, /\*32 camas en stock\*: desde \*REF 385\* y ahorros de hasta \*REF 210\*/);
  assert.match(wa, /No aplica a pedidos personalizados/);
  assert.match(wa, /Toca «Ver ofertas»/);

  const conEnlace = textoDeLaPromo(DICIEMBRE);
  assert.match(conEnlace, /\nhttps:\/\/www\.dekog\.net\/ofertas\n/);
});

test('Diciembre: montos válidos en stock (20 % y precios del PDF); 15 %, 30 % u otros descuentos son inventados', { skip: SIN_DICIEMBRE }, () => {
  delete config.PROMO;
  try {
    assert.deepEqual(montosInventados('¡Tenemos 20 % de descuento en nuestro mobiliario en stock! Los pedidos personalizados no tienen descuento.'), []);
    assert.deepEqual(montosInventados('En ofertas de diciembre, la Hamburgo Queen gris 02 en stock está a REF 850 en vez de REF 1.060: ahorras REF 210.'), []);
    assert.deepEqual(montosInventados('Solo hoy tenemos 15 % de descuento en pedidos personalizados.'), ['15 %']);
    assert.deepEqual(montosInventados('Todo tiene 30 % de descuento.'), ['30 %']);
    assert.deepEqual(montosInventados('La Hamburgo Queen gris 02 en stock te queda en REF 848.'), ['REF 848.']);
    assert.deepEqual(montosInventados('En stock la Hamburgo Queen está a REF 850 y ahorras REF 850.'), ['ahorras REF 850']);
  } finally {
    config.PROMO = 'no';
  }
});

test('Diciembre: tarjeta de una pieza en stock, y «enOferta» solo en modelos/medidas con stock', { skip: SIN_DICIEMBRE }, async () => {
  delete config.PROMO;
  try {
    const t = tarjeta(24, 'Queen', TASA, { oferta: 850 });
    assert.equal(t.oferta, true);
    assert.equal(t.ref, 850);
    assert.equal(t.antes, 1060);
    assert.equal(t.bs, '85.000,00');
    assert.equal(t.enOferta, true);

    assert.equal(tarjeta(48, 'Queen', TASA).enOferta, false); // Toronto solo tiene matrimonial en stock (individual se vendió)
    assert.equal(tarjeta(48, 'Matrimonial', TASA).enOferta, true);
    assert.equal(tarjeta(104, '', TASA).enOferta, false); // sofá Zurich: personalizado, nunca tiene oferta
    assert.equal(hayOfertaEn(48, 'Matrimonial'), true);
    assert.equal(hayOfertaEn(48, 'Individual'), false);

    assert.ok(pideOfertas('¿Qué ofertas de diciembre tienen?'));
    const r = await pensar([{ role: 'user', content: '¿Cuánto cuesta la Toronto queen?' }], 'web');
    assert.deepEqual(r.productos.map((x) => [x.nombre, x.talla, x.enOferta]), [['Toronto', 'Queen 1,60x1,90 M', false]]);
  } finally {
    config.PROMO = 'no';
  }
});

test('Diciembre en la web: portada genérica (?ofertas), cinta, insignia solo en stock, vista rápida, saludo y chat', { skip: SIN_DICIEMBRE }, () => {
  const home = String(leer('src/pages/Home.jsx'));
  assert.ok(home.indexOf('<PromoPortada') > home.indexOf('<HeroSlider') && home.indexOf('<PromoPortada') < home.indexOf('<Catalogo'));
  assert.match(home, /has\('ofertas'\)/);

  const portada = String(leer('src/components/PromoPortada.jsx'));
  assert.match(portada, /PROMO\.web/);
  assert.match(portada, /href="\/ofertas"/);
  assert.match(portada, /Ver el catálogo de ofertas completo/);

  const barra = String(leer('src/components/BarraBlackFriday.jsx'));
  assert.match(barra, /p\.web\?\.cinta/);
  assert.match(barra, /to=\{`\/\?\$\{ancla\}`\}/);
  assert.match(barra, /id=\{`cinta-\$\{ancla\}`\}/);

  const card = String(leer('src/components/ProductCard.jsx'));
  assert.match(card, /insigniaEnTodas === false/);

  const qv = String(leer('src/components/QuickView.jsx'));
  assert.match(qv, /piezasEnStock/);
  assert.match(qv, /mostrarStockPromo/);

  const chat = String(leer('src/components/AsistenteChat.jsx'));
  assert.match(chat, /SALUDO_PROMO/);

  const panel = String(leer('src/components/asistente/AsistentePanel.jsx'));
  assert.match(panel, /href: '\/ofertas'/);
});

test('Diciembre: página dekog.net/ofertas con PDF, 21 páginas WebP, 2 asesoras, og:image y rewrites', { skip: SIN_DICIEMBRE }, () => {
  assert.equal(PROMO.enlace, 'https://www.dekog.net/ofertas');
  assert.equal(PROMO.pdf, 'https://www.dekog.net/promo/mobiliario-en-stock.pdf');
  assert.equal(leer('public/promo/mobiliario-en-stock.pdf').subarray(0, 4).toString(), '%PDF');

  const html = String(leer('public/ofertas.html'));
  // Durante la promo no redirige (Instagram no armaba la vista previa de una página que redirigía, 21-oct); solo después del
  // cierre lleva al catálogo (la prueba de abajo).
  const sinElCierre = html.replace(/if \(Date\.now\(\) >= \d+\) location\.replace\('[^']+'\);/, '');
  assert.ok(!/location\.(replace|assign|href)|http-equiv="refresh"/i.test(sinElCierre), 'ofertas.html no redirige');
  assert.ok(html.includes('href="/promo/mobiliario-en-stock.pdf"'), 'falta el botón de descarga del PDF');
  assert.ok(html.includes('href="/?ofertas#ofertas-stock"'), 'falta el enlace a la colección por medida');
  for (const numero of ['584145847791', '584244006086']) assert.ok(html.includes(`https://wa.me/${numero}?text=`), `falta la línea ${numero}`);

  for (let n = 1; n <= 21; n += 1) {
    const ruta = `promo/catalogo-ofertas/pagina-${String(n).padStart(2, '0')}.webp`;
    assert.ok(html.includes(ruta), `falta ${ruta} en ofertas.html`);
    assert.ok(existe(`public/${ruta}`), `falta public/${ruta}`);
    assert.equal(leer(`public/${ruta}`).subarray(8, 12).toString(), 'WEBP', ruta);
  }

  // Vista previa JPEG 1200 x 630 y flyer diciembre.
  const imgMatch = /property="og:image" content="https:\/\/www\.dekog\.net\/([^"]+)"/.exec(html);
  assert.ok(imgMatch, 'falta og:image');
  const og = leer(`public/${imgMatch[1]}`);
  assert.deepEqual([...og.subarray(0, 3)], [0xff, 0xd8, 0xff], `${imgMatch[1]} no es JPEG`);
  assert.equal(leer('public/promo/diciembre.webp').subarray(8, 12).toString(), 'WEBP');

  // Rewrites en vercel.json antes del comodín.
  const { rewrites } = JSON.parse(String(leer('vercel.json')));
  const comodin = rewrites.findIndex((r) => r.destination === '/index.html');
  for (const ruta of ['/ofertas', '/ofertas/']) {
    const k = rewrites.findIndex((r) => r.source === ruta && r.destination === '/ofertas.html');
    assert.ok(k >= 0 && k < comodin, `${ruta} debe ir antes del comodín`);
  }
});

test('dekog.net/ofertas se apaga sola al terminar diciembre (la misma hora que PROMO.fin) y lleva al catálogo', () => {
  const html = String(leer('public/ofertas.html'));
  const m = /if \(Date\.now\(\) >= (\d+)\) location\.replace\('([^']+)'\)/.exec(html);
  assert.ok(m, 'falta el apagado de la página');
  assert.equal(Number(m[1]), DICIEMBRE.fin);
  assert.equal(m[2], '/?categoria=todos#catalogo');
  // Va antes de cualquier otro script: quien llega después del cierre no ve los precios viejos.
  assert.ok(html.indexOf(m[0]) < html.indexOf('/_vercel/insights/script.js'));
});
