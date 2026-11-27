// Black Friday 2026 (26 al 28-nov, lib/promo.js): lo que sabe el asistente, qué porcentajes puede decir, el enlace que
// pega el servidor, que se apaga solo al terminar, el flyer y la portada. Sin red. Fuera de sus fechas se saltan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIN_BLACK_FRIDAY } from './ayuda.js';
import { config } from '../src/lib/config.js';
import {
  PROMO, BLACK_FRIDAY, promoActiva, promoEnFechas, pideOfertas, textoDeLaPromo, ofertasDe, montosDeLaPromo, textoBlackFriday,
} from '../src/lib/promo.js';
import { montosInventados } from '../src/lib/catalogo.js';
import { sistemaPara } from '../src/lib/prompt.js';
import { politicas } from '../src/lib/conocimiento.js';

const leer = (ruta) => readFileSync(new URL(`../../${ruta}`, import.meta.url));
const VE = (fecha) => Date.parse(`${fecha}-04:00`);

test('Black Friday: del jueves 26 a la medianoche del lunes 30 (hora de Venezuela; se extendió el 27-nov), y después se apaga solo', () => {
  assert.equal(promoEnFechas(BLACK_FRIDAY, VE('2026-11-25T23:59:59')), false);
  assert.equal(promoEnFechas(BLACK_FRIDAY, VE('2026-11-26T00:00:00')), true);
  assert.equal(promoEnFechas(BLACK_FRIDAY, VE('2026-11-29T00:00:00')), true); // el sábado ya no termina
  assert.equal(promoEnFechas(BLACK_FRIDAY, VE('2026-11-30T23:59:59')), true);
  assert.equal(promoEnFechas(BLACK_FRIDAY, VE('2026-12-01T00:00:00')), false);
  assert.deepEqual([BLACK_FRIDAY.stock, BLACK_FRIDAY.personalizado], [30, 15]);
});

test('Black Friday: lo que sabe el asistente (los dos descuentos, el cierre y que no calcule montos)', { skip: SIN_BLACK_FRIDAY }, () => {
  assert.equal(PROMO.id, 'black-friday-2026');
  for (const canal of ['web', 'whatsapp']) {
    const s = sistemaPara(canal);
    assert.match(s, /PROMOCIÓN VIGENTE: BLACK FRIDAY DEKOG/);
    assert.match(s, /30 % off en TODO nuestro stock[\s\S]*best seller/);
    assert.match(s, /15 % off en pedidos personalizados/);
    assert.match(s, /NO calcules tú ese precio con\s+descuento/);
    assert.match(s, /es Black Friday \(30 % en el stock/); // regla 6
    assert.match(s, /los del Black Friday: 30 %/); // regla 8
    assert.doesNotMatch(s, /hasta 20 %|catálogo de ofertas «Mobiliario en stock»/); // nada de la promo de octubre
    // La colección en stock (PDF del 27-nov): cada pieza con su precio de antes, el del Black Friday y el ahorro.
    assert.match(s, /LA COLECCIÓN EN STOCK DEL BLACK FRIDAY \(33 camas/);
    assert.match(s, /\[24\] Hamburgo · Queen · gris 02 en chenille paño: REF 1060 → REF 745 \(ahorra REF 315\)/);
    assert.match(s, /Lyon · King · gris en veteado: REF 755 → REF 530 \(ahorra REF 225\) \(no está en el CATÁLOGO/);
  }
  assert.ok(politicas.some((p) => p.startsWith('Descuentos y promociones: es Black Friday en Dekog hasta el lunes 30')));
  delete config.PROMO;
  try {
    assert.deepEqual(ofertasDe(48).map((o) => [o.medida, o.antes, o.ahora]), [['Matrimonial', 495, 350]]); // la individual se vendió
    assert.ok(montosDeLaPromo().includes(315));
  } finally {
    config.PROMO = 'no';
  }
});

test('Black Friday: la colección es la del PDF (sin las vendidas), el 30 % redondeado y una foto por pieza', () => {
  const o = BLACK_FRIDAY.ofertas;
  assert.equal(o.length, 33);
  for (const p of o) {
    // El 30 % redondeado (la Manila con box nube, 635 → 450, es la más lejos).
    assert.ok(Math.abs(p.antes * 0.7 - p.ahora) <= 6, `${p.modelo} ${p.medida}: ${p.antes} → ${p.ahora}`);
    assert.ok(leer(`public${p.foto}`).subarray(8, 12).toString() === 'WEBP', p.foto);
  }
  assert.equal(new Set(o.map((p) => p.foto)).size, o.length);
  const vendidas = [['Toronto', 'Individual'], ['Milan', 'Matrimonial'], ['Florida', 'Queen', 'crema'], ['Barcelona', 'Queen'],
    ['Manila', 'Queen', 'gris 01'], ['Paris', 'Queen', 'beige']];
  for (const [modelo, medida, color] of vendidas) {
    assert.ok(!o.some((p) => p.modelo === modelo && p.medida === medida && (!color || p.color === color)), `${modelo} ${medida} ${color ?? ''}`);
  }
});

test('Black Friday: el primer mensaje anuncia la colección en stock (cuántas, desde cuánto y el mayor ahorro)', () => {
  const texto = textoBlackFriday(BLACK_FRIDAY, { formato: true });
  assert.match(texto, /🛏️ \*33 camas en stock\* con precio Black Friday: desde \*REF 340\* y ahorros de hasta \*REF 330\*/);
  assert.match(texto, /Toca «Ver el Black Friday» para verlas todas con sus fotos/);
});

test('Black Friday: el 30 % y el 15 % se pueden decir; otro descuento sigue siendo inventado', { skip: SIN_BLACK_FRIDAY }, () => {
  delete config.PROMO;
  try {
    assert.deepEqual(montosInventados('¡Es Black Friday! 30 % off en todo el stock y 15 % off en pedidos personalizados.'), []);
    assert.deepEqual(montosInventados('La Toronto Queen cuesta REF 550 y, por Black Friday, tiene 15 % de descuento.'), []);
    assert.deepEqual(montosInventados('Te hago un 40 % de descuento.'), ['40 %']);
    // Una pieza de la colección en stock: su precio Black Friday, el de antes y el ahorro (los del PDF) valen.
    assert.deepEqual(montosInventados('Con el Black Friday, la Hamburgo Queen gris 02 en stock está a REF 745 en vez de REF 1.060: ahorras REF 315.'), []);
    assert.deepEqual(montosInventados('La Hamburgo Queen en stock te queda en REF 742 por Black Friday.'), ['REF 742']); // 1060 x 0,7: no la calcula
    // El ahorro tiene que ser el de una pieza: «ahorras REF 745» (su precio, no su ahorro) lo dijo la IA el 27-nov.
    assert.deepEqual(montosInventados('Por Black Friday, la Hamburgo Queen en stock está a REF 745 y ahorras REF 745.'), ['ahorras REF 745']);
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
  assert.match(texto, /30 % OFF[\s\S]*15 % OFF[\s\S]*lunes 30 de noviembre/);
});

test('Black Friday: con PROMO=no (interruptor del Worker) no hay promo activa', { skip: SIN_BLACK_FRIDAY }, () => {
  config.PROMO = 'no';
  assert.equal(promoActiva(), null);
  delete config.PROMO;
  assert.equal(promoActiva()?.id, 'black-friday-2026');
  config.PROMO = 'no';
});

test('Black Friday: el flyer es JPEG de verdad (1080 x 1080, sin perfil ICC) y su versión WebP existe', () => {
  const jpg = leer('public/promo/black-friday-lunes.jpg');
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
  assert.equal(leer('public/promo/black-friday-lunes.webp').subarray(8, 12).toString(), 'WEBP');
  assert.equal(BLACK_FRIDAY.imagen, 'https://www.dekog.net/promo/black-friday-lunes.jpg');
  assert.equal(BLACK_FRIDAY.imagenWeb, '/promo/black-friday-lunes.webp');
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

test('Al terminar, el asistente deja de nombrar el Black Friday solo, sin desplegar (27-nov)', () => {
  for (const canal of ['web', 'whatsapp', 'instagram']) {
    assert.match(sistemaPara(canal, VE('2026-11-30T23:59:00')), /PROMOCIÓN VIGENTE: BLACK FRIDAY DEKOG/);
    const despues = sistemaPara(canal, VE('2026-12-01T00:00:00'));
    assert.doesNotMatch(despues, /black friday|PROMOCIÓN VIGENTE/i, canal);
    assert.match(despues, /por ahora no hay ninguna vigente/);
  }
});

test('Con el reloj en 0 al cargar (Worker), lo que se manda a la IA lleva la promo en cada pedido (27-nov, en producción)', async () => {
  const { spawnSync } = await import('node:child_process');
  const { execPath } = await import('node:process');
  const llm = new URL('../src/lib/llm.js', import.meta.url).href;
  // Se carga con Date.now() en 0 (como en Cloudflare) y se pide «en pleno Black Friday» y «después del cierre».
  const codigo = `const real = Date.now; Date.now = () => 0; const m = await import(${JSON.stringify(llm)});
    Date.now = () => Date.parse('2026-11-28T12:00:00-04:00'); const durante = m.parteFija('whatsapp');
    Date.now = () => Date.parse('2026-12-01T00:00:01-04:00'); const despues = m.parteFija('whatsapp');
    console.log(JSON.stringify([durante.includes('BLACK FRIDAY DEKOG'), despues.includes('BLACK FRIDAY DEKOG')]));`;
  const r = spawnSync(execPath, ['--input-type=module', '-e', codigo], { encoding: 'utf8' });
  assert.equal(r.stdout.trim().split('\n').pop(), '[true,false]', r.stderr);
});
