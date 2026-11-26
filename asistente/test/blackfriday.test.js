// Black Friday 2026 (26 al 28-nov, lib/promo.js): lo que sabe el asistente, qué porcentajes puede decir, el enlace que
// pega el servidor, que se apaga solo al terminar, el flyer y la portada. Sin red. Fuera de sus fechas se saltan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIN_BLACK_FRIDAY } from './ayuda.js';
import { config } from '../src/lib/config.js';
import {
  PROMO, BLACK_FRIDAY, promoActiva, promoEnFechas, pideOfertas, textoDeLaPromo, ofertasDe, montosDeLaPromo,
} from '../src/lib/promo.js';
import { montosInventados } from '../src/lib/catalogo.js';
import { sistemaPara } from '../src/lib/prompt.js';
import { politicas } from '../src/lib/conocimiento.js';

const leer = (ruta) => readFileSync(new URL(`../../${ruta}`, import.meta.url));
const VE = (fecha) => Date.parse(`${fecha}-04:00`);

test('Black Friday: del jueves 26 a la medianoche del sábado 28 (hora de Venezuela), y después se apaga solo', () => {
  assert.equal(promoEnFechas(BLACK_FRIDAY, VE('2026-11-25T23:59:59')), false);
  assert.equal(promoEnFechas(BLACK_FRIDAY, VE('2026-11-26T00:00:00')), true);
  assert.equal(promoEnFechas(BLACK_FRIDAY, VE('2026-11-28T23:59:59')), true);
  assert.equal(promoEnFechas(BLACK_FRIDAY, VE('2026-11-29T00:00:00')), false);
  assert.deepEqual([BLACK_FRIDAY.stock, BLACK_FRIDAY.personalizado], [30, 15]);
});

test('Black Friday: lo que sabe el asistente (los dos descuentos, el cierre y que no calcule montos)', { skip: SIN_BLACK_FRIDAY }, () => {
  assert.equal(PROMO.id, 'black-friday-2026');
  for (const canal of ['web', 'whatsapp']) {
    const s = sistemaPara(canal);
    assert.match(s, /PROMOCIÓN VIGENTE: BLACK FRIDAY DEKOG/);
    assert.match(s, /30 % off en TODO nuestro stock[\s\S]*best seller/);
    assert.match(s, /15 % off en pedidos personalizados/);
    assert.match(s, /NO calcules tú el precio con descuento/);
    assert.match(s, /es Black Friday \(30 % en el stock/); // regla 6
    assert.match(s, /los del Black Friday: 30 %/); // regla 8
    assert.doesNotMatch(s, /hasta 20 %|catálogo de ofertas «Mobiliario en stock»/); // nada de la promo de octubre
  }
  assert.ok(politicas.some((p) => p.startsWith('Descuentos y promociones: es Black Friday en Dekog hasta el sábado 28')));
  // Sin lista de piezas todavía: ninguna pieza en oferta ni montos de oferta.
  assert.deepEqual([ofertasDe(48), montosDeLaPromo()], [[], []]);
});

test('Black Friday: el 30 % y el 15 % se pueden decir; otro descuento sigue siendo inventado', { skip: SIN_BLACK_FRIDAY }, () => {
  delete config.PROMO;
  try {
    assert.deepEqual(montosInventados('¡Es Black Friday! 30 % off en todo el stock y 15 % off en pedidos personalizados.'), []);
    assert.deepEqual(montosInventados('La Toronto Queen cuesta REF 550 y, por Black Friday, tiene 15 % de descuento.'), []);
    assert.deepEqual(montosInventados('Te hago un 40 % de descuento.'), ['40 %']);
    assert.deepEqual(montosInventados('La Toronto Queen te queda en REF 467,50 con el Black Friday.'), ['REF 467,50']); // no calcula
  } finally {
    config.PROMO = 'no';
  }
});

test('Black Friday: «black friday» cuenta como pregunta por ofertas, y su enlace tiene nombre propio', { skip: SIN_BLACK_FRIDAY }, () => {
  for (const t of ['¿Qué tienen en black friday?', 'Vi lo del Black Friday', 'info del blackfriday', '¿hay ofertas?']) assert.ok(pideOfertas(t), t);
  assert.ok(!pideOfertas('¿Cuánto cuesta la Toronto?'));
  assert.equal(PROMO.nombreEnlace, '🖤 Black Friday Dekog');
  const texto = textoDeLaPromo(PROMO); // el respaldo sin botón (y el de Instagram): el enlace solo en su línea
  assert.match(texto, /\nhttps:\/\/www\.dekog\.net\/\?black-friday#black-friday\n/);
  assert.match(texto, /30 % OFF[\s\S]*15 % OFF[\s\S]*sábado 28 de noviembre/);
});

test('Black Friday: con PROMO=no (interruptor del Worker) no hay promo activa', { skip: SIN_BLACK_FRIDAY }, () => {
  config.PROMO = 'no';
  assert.equal(promoActiva(), null);
  delete config.PROMO;
  assert.equal(promoActiva()?.id, 'black-friday-2026');
  config.PROMO = 'no';
});

test('Black Friday: el flyer es JPEG de verdad (1080 x 1080, sin perfil ICC) y su versión WebP existe', () => {
  const jpg = leer('public/promo/black-friday.jpg');
  assert.ok(jpg[0] === 0xff && jpg[1] === 0xd8, 'no es JPEG');
  // SOF0/SOF2: alto y ancho; ningún segmento APP2 (perfil ICC).
  let i = 2;
  let tam = null;
  let icc = false;
  while (i < jpg.length) {
    const marca = jpg[i + 1];
    const largo = jpg.readUInt16BE(i + 2);
    if (marca === 0xe2) icc = true;
    if (marca === 0xc0 || marca === 0xc2) { tam = [jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)]; break; }
    i += 2 + largo;
  }
  assert.deepEqual(tam, [1080, 1080]);
  assert.equal(icc, false);
  assert.ok(jpg.length < 300 * 1024);
  assert.equal(leer('public/promo/black-friday.webp').subarray(8, 12).toString(), 'WEBP');
  assert.equal(BLACK_FRIDAY.imagen, 'https://www.dekog.net/promo/black-friday.jpg');
  assert.equal(BLACK_FRIDAY.imagenWeb, '/promo/black-friday.webp');
});

test('Black Friday en la web: la sección de la portada, ?black-friday, la marca de las tarjetas y el chat', () => {
  const home = String(leer('src/pages/Home.jsx'));
  assert.ok(home.indexOf('<BlackFriday') > home.indexOf('<HeroSlider') && home.indexOf('<BlackFriday') < home.indexOf('<Catalogo'));
  assert.match(home, /has\('black-friday'\)/);
  const seccion = String(leer('src/components/BlackFriday.jsx'));
  assert.match(seccion, /id="black-friday"/);
  assert.match(seccion, /promoEnFechas\(promo\)/); // desaparece al terminar
  assert.match(String(leer('src/components/ProductCard.jsx')), /Black Friday · hasta -\{BLACK_FRIDAY\.stock\}%/);
  assert.match(String(leer('src/components/asistente/AsistentePanel.jsx')), /¡Es Black Friday en Dekog!/);
});

test('La promo no depende de la hora al cargar: en un Worker, Date.now() da 0 fuera de un pedido (26-nov)', async () => {
  const { spawnSync } = await import('node:child_process');
  const { execPath } = await import('node:process');
  const promo = new URL('../src/lib/promo.js', import.meta.url).href;
  const r = spawnSync(execPath, ['--input-type=module', '-e', `Date.now = () => 0; const m = await import(${JSON.stringify(promo)}); console.log(m.PROMO ? m.PROMO.id : 'null');`], { encoding: 'utf8' });
  assert.equal(r.stdout.trim(), 'black-friday-2026', r.stderr);
});
