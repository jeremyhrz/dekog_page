/**
 * La promoción de Dekog, cuando hay una. La usan el asistente en WhatsApp, Instagram y la web, el chat de la web (saludo y
 * tarjeta de la promo) y la portada (sección del Black Friday y la marca en las tarjetas del catálogo).
 *
 * Qué hace con ella el asistente:
 *   - dice que SÍ hay descuentos y cuáles, y manda el enlace de la promo;
 *   - a cada cliente le manda UNA vez por promo un mensaje con la imagen y el enlace (el Black Friday, ANTES de su
 *     respuesta: es lo primero que ve, pedido del 26-nov);
 *   - si la promo trae piezas en stock (`ofertas`, `copetes`), conoce cada una y la muestra en la tarjeta.
 *
 * Cada promo trae sus textos (`tipo` dice cuáles usa el prompt y el mensaje). Otra promo: otro `id` (así cada cliente
 * vuelve a ver el mensaje), sus imágenes (dekog_trabajo/promo) y sus fechas. Fuera de sus fechas, PROMO = null y todo vuelve
 * a «por ahora no hay promociones».
 */
import { config } from './config.js';

// Hora de Venezuela (UTC-4, sin horario de verano).
const VE = (fecha) => Date.parse(`${fecha}-04:00`);

/**
 * Black Friday 2026 (historias y publicación de @dekog.home del 23 y el 26-nov): «72 horas off», del jueves 26 al sábado 28
 * de noviembre; el 27-nov la dueña lo extendió hasta el lunes 30 (y dejó el 15 % de personalizados). 30 % off en todo el stock y en los best seller; 15 % off en pedidos personalizados (lo que se fabrica a
 * pedido). La publicación dice «TODO con 30 % off», pero las historias separan stock (30 %) de personalizados (15 %).
 * La colección en stock (OFERTAS_BLACK_FRIDAY, más abajo) es el PDF «Mobiliario en stock» que mandó la dueña el 27-nov.
 */
const BLACK_FRIDAY = {
  id: 'black-friday-2026',
  tipo: 'black-friday',
  titulo: 'Black Friday: 30 % off en todo nuestro stock y 15 % off en pedidos personalizados',
  hasta: 30,
  stock: 30,
  personalizado: 15,
  porcentajes: [30, 15],
  inicio: VE('2026-11-26T00:00:00'),
  fin: VE('2026-12-01T00:00:00'), // extendido (27-nov): el lunes 30 hasta la medianoche
  cierre: 'hasta el lunes 30 de noviembre',
  hastaCorto: 'hasta el lunes',
  dias: 'Del 26 al 30 de noviembre',
  // La sección del Black Friday en la portada (src/components/BlackFriday.jsx), con la colección en stock.
  enlace: 'https://www.dekog.net/?black-friday#black-friday',
  nombreEnlace: '🖤 Black Friday Dekog',
  boton: 'Ver el Black Friday',
  // Nombre nuevo al extenderlo (27-nov) para que WhatsApp no use el flyer viejo; sin «?v=»: WhatsApp quiere un .jpg al final.
  imagen: 'https://www.dekog.net/promo/black-friday-lunes.jpg',
  imagenWeb: '/promo/black-friday-lunes.webp',
  ofertas: [],
  copetes: [],
};

/*
 * La promo de octubre (catálogo de ofertas «Mobiliario en stock», PDF en Drive que mandó la dueña el 21-oct-2026). Terminó el
 * 3-nov (la dueña: «Quitar el 20 % de descuento… Ya no lo tenemos disponible»). Queda aquí con sus piezas por si vuelve:
 * habría que devolver public/ofertas.html, sus dos rewrites de vercel.json y sus imágenes de public/promo/ (en git).
 */
const STOCK_OCTUBRE = {
  id: 'stock-2026-10',
  tipo: 'stock',
  titulo: 'Hasta 20 % de descuento en mobiliario en stock',
  hasta: 20,
  porcentajes: [20],
  inicio: VE('2026-10-21T00:00:00'),
  fin: VE('2026-11-03T00:00:00'),
  enlace: 'https://www.dekog.net/ofertas',
  nombreEnlace: '🏷️ Catálogo de ofertas',
  boton: 'Ver ofertas',
  pdf: 'https://drive.google.com/file/d/11zOVmCloih4kKsjbuVt7HLGT4EvPrU2-/view?usp=sharing',
  // JPEG de verdad (WhatsApp rechaza una imagen cuyo tipo no coincide con la extensión) y una WebP liviana para la web.
  imagen: 'https://www.dekog.net/promo/promo-stock.jpg',
  imagenWeb: '/promo/promo-stock.webp',
};

/**
 * Ofertas de diciembre 2026 (la dueña, 2-dic): «lo mismo que el Black Friday, pero 20 % y todo el mes de diciembre»,
 * SOLO en la mercancía en stock (el PDF «Mobiliario en stock (18)»): los pedidos mandados a hacer desde cero no tienen
 * descuento. Y el enlace de la promo de octubre, dekog.net/ofertas: una página de la web con el catálogo de ofertas
 * adentro (public/ofertas.html, con las páginas del PDF). En la portada, la misma sección que el Black Friday
 * (src/components/PromoPortada.jsx) con los textos de `web`.
 */
const DICIEMBRE = {
  id: 'stock-2026-12',
  tipo: 'stock',
  nombre: 'Ofertas de diciembre',
  titulo: '20 % de descuento en todo nuestro mobiliario en stock',
  hasta: 20,
  stock: 20,
  porcentajes: [20],
  inicio: VE('2026-12-01T00:00:00'),
  fin: VE('2027-01-01T00:00:00'), // el 31 de diciembre hasta la medianoche
  cierre: 'hasta el 31 de diciembre',
  hastaCorto: 'todo diciembre',
  dias: 'Del 1 al 31 de diciembre',
  enlace: 'https://www.dekog.net/ofertas',
  nombreEnlace: '🏷️ Catálogo de ofertas',
  boton: 'Ver ofertas',
  pdf: 'https://www.dekog.net/promo/mobiliario-en-stock.pdf',
  imagen: 'https://www.dekog.net/promo/diciembre.jpg',
  imagenWeb: '/promo/diciembre.webp',
  ofertas: [],
  copetes: [],
  // Los textos de la portada, la cinta, las tarjetas y el chat de la web (src/components).
  web: {
    ancla: 'ofertas',
    antetitulo: 'Dekog Home · Todo diciembre',
    titulo: ['Ofertas de', 'DICIEMBRE'],
    sello: 'Solo mobiliario en stock',
    ofertas: [{ porcentaje: 20, rotulo: 'Mobiliario en stock', texto: 'En todas nuestras camas ya fabricadas' }],
    aclaracion: 'No aplica a pedidos personalizados (fabricados desde cero).',
    whatsapp: 'Hola, quiero aprovechar las ofertas de diciembre de Dekog 🏷️',
    cinta: ['Ofertas de diciembre', '20 % OFF en todo el mobiliario en stock', 'Todo diciembre', 'Hasta agotar existencia'],
    insignia: 'En stock · -20%',
    insigniaEnTodas: false, // solo en los modelos que tienen piezas en stock
    saludo: {
      '/': '🏷️ ¡Ofertas de diciembre en Dekog! 20 % off en nuestro mobiliario en stock, todo el mes. ¿Te ayudo a elegir?',
      '/home': '🏷️ Diciembre: 20 % off en camas en stock. Te digo modelos y precios al instante.',
    },
  },
};

/**
 * La promo encendida, o null. A MANO y no por la fecha: en un Worker de Cloudflare el reloj no corre mientras se carga el
 * código (Date.now() da 0 fuera de un pedido), así que mirar la fecha aquí la dejaba siempre apagada (26-nov). Las fechas
 * se miran en cada pedido (promoActiva) y en el navegador (promoEnFechas): fuera de ellas no sale ni el mensaje ni la
 * sección. Al terminar, ponerla en null y publicar (el prompt la nombra mientras esté encendida).
 */
const enFechas = (p, ahora = Date.now()) => ahora >= p.inicio && ahora < p.fin;
export const PROMO = DICIEMBRE;
/** ¿Sigue en sus fechas? La portada lo mira cada segundo (la cuenta regresiva) para quitar el Black Friday a tiempo. */
export const promoEnFechas = (p = PROMO, ahora = Date.now()) => Boolean(p) && enFechas(p, ahora);

/** La promo, o null si no hay (o si la variable PROMO=no del Worker apaga el mensaje y el enlace; las pruebas la usan). */
export const promoActiva = () => (PROMO && config.PROMO !== 'no' && enFechas(PROMO) ? PROMO : null);
export { BLACK_FRIDAY, STOCK_OCTUBRE, DICIEMBRE };

/*
 * Las piezas del PDF, transcritas una por una el 21-oct-2026. `id`: el modelo en src/data/productos.js (null si no está
 * en el catálogo de la web). `antes` y `ahora` son los del PDF, aunque no coincidan con el catálogo: la París Queen dice
 * REF 930 (el catálogo, 990) y las dos Bruselas están en «King» a REF 890 (el precio de la Queen). Lo confirma la dueña.
 */
export const OFERTAS = [
  { id: 32, modelo: 'Máximo', medida: 'Individual', color: 'negro y blanco', tela: 'terciopelo', antes: 520, ahora: 420 },
  { id: null, modelo: 'Zoe', medida: 'Individual', color: 'gris 01', tela: 'terciopelo', antes: 580, ahora: 465 },
  { id: null, modelo: 'Nube', medida: 'Individual', color: 'rosa', tela: 'chenille paño', antes: 635, ahora: 510 },
  { id: 48, modelo: 'Toronto', medida: 'Individual', color: 'gris 02', tela: 'chenille paño', antes: 405, ahora: 330 },
  { id: 28, modelo: 'Italia', medida: 'Individual', color: 'beige', tela: 'chenille paño', antes: 480, ahora: 385 },
  { id: null, modelo: 'Toledo', medida: 'Individual', color: 'gris 01', tela: 'chenille paño', antes: 735, ahora: 590 },
  { id: 39, modelo: 'Noa', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 720, ahora: 580 },
  { id: 39, modelo: 'Noa', medida: 'Matrimonial', color: 'fucsia', tela: 'terciopelo', antes: 720, ahora: 580 },
  { id: 39, modelo: 'Noa', medida: 'Matrimonial', color: 'rosa vieja', tela: 'terciopelo', antes: 720, ahora: 580 },
  { id: 29, modelo: 'Jana', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 620, ahora: 580 },
  { id: 29, modelo: 'Jana', medida: 'Matrimonial', color: 'rosa viejo', tela: 'terciopelo', antes: 620, ahora: 495 },
  { id: 4, modelo: 'Aurora', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 810, ahora: 650 },
  { id: 4, modelo: 'Aurora', medida: 'Matrimonial', color: 'rosa vieja', tela: 'zaga', antes: 810, ahora: 650 },
  { id: 4, modelo: 'Aurora', medida: 'Matrimonial', color: 'rosa vieja', tela: 'terciopelo', antes: 980, ahora: 780, nota: 'con box individual dúplex' },
  { id: 11, modelo: 'Chicago', medida: 'Matrimonial', color: 'gris 01', tela: 'chenille paño', antes: 640, ahora: 515 },
  { id: 24, modelo: 'Hamburgo', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 980, ahora: 785 },
  { id: 24, modelo: 'Hamburgo', medida: 'Matrimonial', color: 'beige', tela: 'chenille paño', antes: 980, ahora: 785 },
  { id: 33, modelo: 'Milan', medida: 'Matrimonial', color: 'plata', tela: 'cedrito', antes: 510, ahora: 410 },
  { id: 48, modelo: 'Toronto', medida: 'Matrimonial', color: 'gris', tela: 'sedoso', antes: 495, ahora: 395 },
  { id: 31, modelo: 'Manila', medida: 'Matrimonial', color: 'café oscuro', tela: '', antes: 635, ahora: 510, nota: 'con box nube' },
  { id: 71, modelo: 'Oslo', medida: 'Matrimonial', color: 'gris oscuro', tela: 'chenille rasgado', antes: 655, ahora: 525 },
  { id: 28, modelo: 'Italia', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 550, ahora: 440 },
  { id: 31, modelo: 'Manila', medida: 'Queen', color: 'gris 02', tela: 'chenille paño', antes: 520, ahora: 420 },
  { id: 31, modelo: 'Manila', medida: 'Queen', color: 'gris oscuro', tela: 'lino', antes: 520, ahora: 420 },
  { id: 31, modelo: 'Manila', medida: 'Queen', color: 'gris 01', tela: 'terciopelo', antes: 520, ahora: 420 },
  { id: 24, modelo: 'Hamburgo', medida: 'Queen', color: 'gris azulado', tela: 'marmolizado', antes: 1060, ahora: 850 },
  { id: 6, modelo: 'Bali', medida: 'Queen', color: 'beige', tela: 'chenille paño', antes: 990, ahora: 790 },
  { id: 40, modelo: 'Paris', medida: 'Queen', color: 'beige', tela: 'chenille paño', antes: 930, ahora: 750 },
  { id: 40, modelo: 'Paris', medida: 'Queen', color: 'gris 01', tela: 'chenille paño', antes: 930, ahora: 750 },
  { id: 21, modelo: 'Florida', medida: 'Queen', color: 'gris', tela: 'veteado', antes: 850, ahora: 680 },
  { id: 21, modelo: 'Florida', medida: 'Queen', color: 'crema', tela: 'zaga', antes: 850, ahora: 680 },
  { id: 8, modelo: 'Barcelona', medida: 'Queen', color: 'gris 01', tela: 'chenille paño', antes: 1125, ahora: 900 },
  { id: 22, modelo: 'Georgia', medida: 'Queen', color: 'plata', tela: 'cedritos', antes: 665, ahora: 535 },
  { id: 53, modelo: 'Bruselas', medida: 'King', color: 'gris azulado', tela: '', antes: 890, ahora: 715 },
  { id: 53, modelo: 'Bruselas', medida: 'King', color: 'crema', tela: 'mirandela', antes: 890, ahora: 715 },
  { id: null, modelo: 'Lyon', medida: 'King', color: 'gris', tela: 'veteado', antes: 755, ahora: 605 },
];

// La sección «Copetes» del PDF: solo el cabecero, en stock, con un precio (sin precio anterior: no se dice descuento).
export const COPETES = [
  { id: 32, modelo: 'Máximo', medida: 'Individual', color: 'blanco y negro', tela: 'terciopelo', precio: 315 },
  { id: 39, modelo: 'Noa', medida: 'Individual', color: 'rosa vieja', tela: 'terciopelo', precio: 390 },
  { id: 74, modelo: 'Venecia', medida: 'Matrimonial', color: 'rosa', tela: 'zaga', precio: 310 },
  { id: 31, modelo: 'Manila', medida: 'Matrimonial', color: 'gris 01', tela: 'chenille paño', precio: 290 },
  { id: 28, modelo: 'Italia', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', precio: 330 },
  { id: 28, modelo: 'Italia', medida: 'Matrimonial', color: 'gris 01', tela: 'chenille paño', precio: 330 },
  { id: 29, modelo: 'Jana', medida: 'Matrimonial', color: 'gris 01', tela: 'chenille paño', precio: 375 },
  { id: 29, modelo: 'Jana', medida: 'Matrimonial', color: 'rosa bebé', tela: 'terciopelo', precio: 375 },
  { id: 44, modelo: 'Sydney', medida: 'Queen', color: 'gris 01', tela: 'terciopelo', precio: 435 }, // el PDF dice «Sidney»
  { id: 45, modelo: 'Tailandia', medida: 'King', color: 'gris', tela: 'cedrito', precio: 835 },
  { id: 30, modelo: 'London', medida: 'King', color: 'gris 01', tela: 'terciopelo', precio: 835 },
  { id: 31, modelo: 'Manila', medida: 'King', color: 'gris 01', tela: 'terciopelo', precio: 455 },
];

STOCK_OCTUBRE.ofertas = OFERTAS;
STOCK_OCTUBRE.copetes = COPETES;

/*
 * La colección en stock del Black Friday: el PDF «Mobiliario en stock» que mandó la dueña el 27-nov-2026, transcrito pieza
 * por pieza. `antes` y `ahora` son los del PDF (el 30 % redondeado a 5). Fuera las 6 que dicen VENDIDA: Toronto individual,
 * Milan matrimonial, Manila Queen gris 01, París Queen beige, Florida Queen crema y Barcelona Queen. La París de REF 1.100:
 * el PDF la muestra en beige y dice «BEIGE - VENDIDA / GRIS 01 - DISPONIBLE» (queda la gris 01; la foto es la beige).
 * `foto`: public/promo/black-friday/ (sacadas del PDF; dekog_trabajo/promo/stock_bf/preparar.py). Sin copetes.
 */
const BF = '/promo/stock/';
export const OFERTAS_BLACK_FRIDAY = [
  { id: 32, modelo: 'Máximo', medida: 'Individual', color: 'negro y blanco', tela: 'terciopelo', antes: 520, ahora: 365, foto: `${BF}maximo-individual.webp` },
  { id: null, modelo: 'Zoe', medida: 'Individual', color: 'gris 01', tela: 'terciopelo', antes: 580, ahora: 410, foto: `${BF}zoe-individual.webp` },
  { id: 28, modelo: 'Italia', medida: 'Individual', color: 'beige', tela: 'chenille paño', antes: 480, ahora: 340, foto: `${BF}italia-individual-beige.webp` },
  { id: null, modelo: 'Nube', medida: 'Individual', color: 'rosa', tela: 'chenille paño', antes: 635, ahora: 445, foto: `${BF}nube-individual.webp` },
  { id: null, modelo: 'Toledo', medida: 'Individual', color: 'gris 01', tela: 'chenille paño', antes: 735, ahora: 515, foto: `${BF}toledo-individual.webp` },
  { id: 39, modelo: 'Noa', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 720, ahora: 505, foto: `${BF}noa-matrimonial-gris.webp` },
  { id: 39, modelo: 'Noa', medida: 'Matrimonial', color: 'fucsia', tela: 'terciopelo', antes: 720, ahora: 505, foto: `${BF}noa-matrimonial-fucsia.webp` },
  { id: 39, modelo: 'Noa', medida: 'Matrimonial', color: 'rosa vieja', tela: 'terciopelo', antes: 720, ahora: 505, foto: `${BF}noa-matrimonial-rosa.webp` },
  { id: 29, modelo: 'Jana', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 620, ahora: 435, foto: `${BF}jana-matrimonial-gris.webp` },
  { id: 29, modelo: 'Jana', medida: 'Matrimonial', color: 'rosa viejo', tela: 'terciopelo', antes: 620, ahora: 435, foto: `${BF}jana-matrimonial-rosa.webp` },
  { id: 4, modelo: 'Aurora', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 810, ahora: 570, foto: `${BF}aurora-matrimonial-gris.webp` },
  { id: 4, modelo: 'Aurora', medida: 'Matrimonial', color: 'rosa vieja', tela: 'zaga', antes: 810, ahora: 570, foto: `${BF}aurora-matrimonial-rosa-zaga.webp` },
  { id: 4, modelo: 'Aurora', medida: 'Matrimonial', color: 'rosa vieja', tela: 'terciopelo', antes: 980, ahora: 690, nota: 'con box individual dúplex', foto: `${BF}aurora-matrimonial-duplex.webp` },
  { id: 11, modelo: 'Chicago', medida: 'Matrimonial', color: 'gris 01', tela: 'chenille paño', antes: 640, ahora: 450, foto: `${BF}chicago-matrimonial.webp` },
  { id: 24, modelo: 'Hamburgo', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 980, ahora: 690, foto: `${BF}hamburgo-matrimonial-gris.webp` },
  { id: 24, modelo: 'Hamburgo', medida: 'Matrimonial', color: 'beige', tela: 'chenille paño', antes: 980, ahora: 690, foto: `${BF}hamburgo-matrimonial-beige.webp` },
  { id: 48, modelo: 'Toronto', medida: 'Matrimonial', color: 'gris', tela: 'sedoso', antes: 495, ahora: 350, foto: `${BF}toronto-matrimonial.webp` },
  { id: 31, modelo: 'Manila', medida: 'Matrimonial', color: 'café oscuro', tela: '', antes: 635, ahora: 450, nota: 'con box nube', foto: `${BF}manila-matrimonial-cafe.webp` },
  { id: 71, modelo: 'Oslo', medida: 'Matrimonial', color: 'gris oscuro', tela: 'chenille rasgado', antes: 655, ahora: 460, foto: `${BF}oslo-matrimonial.webp` },
  { id: 28, modelo: 'Italia', medida: 'Matrimonial', color: 'gris 01', tela: 'terciopelo', antes: 550, ahora: 385, foto: `${BF}italia-matrimonial-gris.webp` },
  { id: 31, modelo: 'Manila', medida: 'Queen', color: 'gris 02', tela: 'chenille paño', antes: 520, ahora: 365, foto: `${BF}manila-queen-gris02.webp` },
  { id: 31, modelo: 'Manila', medida: 'Queen', color: 'gris oscuro', tela: 'lino', antes: 520, ahora: 365, foto: `${BF}manila-queen-lino.webp` },
  { id: 24, modelo: 'Hamburgo', medida: 'Queen', color: 'gris 02', tela: 'chenille paño', antes: 1060, ahora: 745, foto: `${BF}hamburgo-queen-gris02.webp` },
  { id: 24, modelo: 'Hamburgo', medida: 'Queen', color: 'gris 01', tela: 'terciopelo', antes: 1060, ahora: 745, foto: `${BF}hamburgo-queen-gris01.webp` },
  { id: 24, modelo: 'Hamburgo', medida: 'Queen', color: 'gris azulado', tela: 'marmolizado', antes: 1060, ahora: 745, foto: `${BF}hamburgo-queen-azulado.webp` },
  { id: 6, modelo: 'Bali', medida: 'Queen', color: 'beige', tela: 'chenille paño', antes: 990, ahora: 695, foto: `${BF}bali-queen.webp` },
  { id: 40, modelo: 'Paris', medida: 'Queen', color: 'gris 01', tela: 'chenille paño', antes: 1100, ahora: 770, foto: `${BF}paris-queen-1100.webp`, fotoNota: 'En la foto, la beige (ya vendida): queda en gris 01' },
  { id: 40, modelo: 'Paris', medida: 'Queen', color: 'gris 01', tela: 'chenille paño', antes: 930, ahora: 650, foto: `${BF}paris-queen-gris.webp` },
  { id: 21, modelo: 'Florida', medida: 'Queen', color: 'gris', tela: 'veteado', antes: 850, ahora: 595, foto: `${BF}florida-queen-gris.webp` },
  { id: 22, modelo: 'Georgia', medida: 'Queen', color: 'plata', tela: 'cedritos', antes: 665, ahora: 465, foto: `${BF}georgia-queen.webp` },
  { id: 53, modelo: 'Bruselas', medida: 'King', color: 'gris azulado', tela: '', antes: 1020, ahora: 715, foto: `${BF}bruselas-king-azulado.webp` },
  { id: 53, modelo: 'Bruselas', medida: 'King', color: 'crema', tela: 'mirandela', antes: 1020, ahora: 715, foto: `${BF}bruselas-king-crema.webp` },
  { id: null, modelo: 'Lyon', medida: 'King', color: 'gris', tela: 'veteado', antes: 755, ahora: 530, foto: `${BF}lyon-king.webp` },
];
BLACK_FRIDAY.ofertas = OFERTAS_BLACK_FRIDAY;

/*
 * Las piezas de diciembre: el PDF «Mobiliario en stock (18)» que mandó la dueña el 2-dic, transcrito pieza por pieza, con
 * sus precios (el 20 %, redondeado como lo redondea el PDF). Las mismas fotos del Black Friday. Fuera las VENDIDAS
 * (Toronto individual, Milan, Manila Queen gris 01, Florida crema, Barcelona). La París: la página 16 muestra la beige
 * (vendida) con «GRIS 01 - DISPONIBLE» y REF 1.100 → 750, y la 17 la gris 01 de REF 930 → 750: es UNA pieza, la gris 01
 * de la página 17 (en el Black Friday se contó dos veces). La Jana gris 01 sale a 500 y la rosa a 495, como dice el PDF.
 */
export const OFERTAS_DICIEMBRE = [
  ['Máximo', 'Individual', 'negro y blanco', 'terciopelo', 520, 420],
  ['Zoe', 'Individual', 'gris 01', 'terciopelo', 580, 465],
  ['Italia', 'Individual', 'beige', 'chenille paño', 480, 385],
  ['Nube', 'Individual', 'rosa', 'chenille paño', 635, 510],
  ['Toledo', 'Individual', 'gris 01', 'chenille paño', 735, 590],
  ['Noa', 'Matrimonial', 'gris 01', 'terciopelo', 720, 580],
  ['Noa', 'Matrimonial', 'fucsia', 'terciopelo', 720, 580],
  ['Noa', 'Matrimonial', 'rosa vieja', 'terciopelo', 720, 580],
  ['Jana', 'Matrimonial', 'gris 01', 'terciopelo', 620, 500],
  ['Jana', 'Matrimonial', 'rosa viejo', 'terciopelo', 620, 495],
  ['Aurora', 'Matrimonial', 'gris 01', 'terciopelo', 810, 650],
  ['Aurora', 'Matrimonial', 'rosa vieja', 'zaga', 810, 650],
  ['Aurora', 'Matrimonial', 'rosa vieja', 'terciopelo', 980, 785, 'con box individual dúplex'],
  ['Chicago', 'Matrimonial', 'gris 01', 'chenille paño', 640, 515],
  ['Hamburgo', 'Matrimonial', 'gris 01', 'terciopelo', 980, 785],
  ['Hamburgo', 'Matrimonial', 'beige', 'chenille paño', 980, 785],
  ['Toronto', 'Matrimonial', 'gris', 'sedoso', 495, 395],
  ['Manila', 'Matrimonial', 'café oscuro', '', 635, 510, 'con box nube'],
  ['Oslo', 'Matrimonial', 'gris oscuro', 'chenille rasgado', 655, 525],
  ['Italia', 'Matrimonial', 'gris 01', 'terciopelo', 550, 440],
  ['Manila', 'Queen', 'gris 02', 'chenille paño', 520, 420],
  ['Manila', 'Queen', 'gris oscuro', 'lino', 520, 420],
  ['Hamburgo', 'Queen', 'gris 02', 'chenille paño', 1060, 850],
  ['Hamburgo', 'Queen', 'gris 01', 'terciopelo', 1060, 850],
  ['Hamburgo', 'Queen', 'gris azulado', 'marmolizado', 1060, 850],
  ['Bali', 'Queen', 'beige', 'chenille paño', 990, 790],
  ['Paris', 'Queen', 'gris 01', 'chenille paño', 930, 750],
  ['Florida', 'Queen', 'gris', 'veteado', 850, 680],
  ['Georgia', 'Queen', 'plata', 'cedritos', 665, 535],
  ['Bruselas', 'King', 'gris azulado', '', 1020, 815],
  ['Bruselas', 'King', 'crema', 'mirandela', 1020, 815],
  ['Lyon', 'King', 'gris', 'veteado', 755, 605],
].map(([modelo, medida, color, tela, antes, ahora, nota]) => {
  // El id del catálogo y la foto, los de esa misma pieza en el Black Friday (las mismas fotos del PDF).
  const igual = OFERTAS_BLACK_FRIDAY.find((o) => o.modelo === modelo && o.medida === medida && o.color === color && o.tela === tela
    && (modelo !== 'Paris' || o.antes === 930));
  if (!igual) throw new Error(`Pieza de diciembre sin foto: ${modelo} ${medida} ${color}`);
  return { id: igual.id, modelo, medida, color, tela, antes, ahora, ...(nota ? { nota } : {}), foto: igual.foto };
});
DICIEMBRE.ofertas = OFERTAS_DICIEMBRE;

/**
 * Todos los montos REF de la promo: los de antes, los de oferta, el ahorro de cada pieza (el PDF del Black Friday lo dice:
 * «AHORRO 155») y los copetes (catalogo.js los acepta en el texto).
 */
export function montosDeLaPromo() {
  return PROMO ? [...PROMO.ofertas.flatMap((o) => [o.antes, o.ahora, o.antes - o.ahora]), ...PROMO.copetes.map((c) => c.precio)] : [];
}

const plano = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** Las piezas en oferta de un modelo del catálogo (por su id). */
export function ofertasDe(id) {
  const p = promoActiva();
  return p ? p.ofertas.filter((o) => o.id !== null && o.id === Number(id)) : [];
}

/** Los copetes en stock de un modelo del catálogo (por su id). */
export function copetesDe(id) {
  const p = promoActiva();
  return p ? p.copetes.filter((c) => c.id === Number(id)) : [];
}

/**
 * Las piezas de ese modelo con ese precio de oferta (y en esa medida, si se sabe: «Queen 1,60x1,90 M» o «Queen»).
 * Varias si hay más de un color al mismo precio (las tres Noa matrimoniales); [] si no hay ninguna así.
 */
export function ofertaElegida(id, medida, precio) {
  const m = plano(medida);
  return ofertasDe(id).filter((o) => o.ahora === Number(precio) && (!m || m.startsWith(plano(o.medida))));
}

/**
 * Los copetes en stock de ese modelo con ese precio (y en esa medida, si se sabe: «King 2,00x2,00 M» o «King»). Varios si
 * hay más de una tela al mismo precio (los dos de la Italia matrimonial); [] si no hay ninguno así.
 */
export function copeteElegido(id, medida, precio) {
  const m = plano(medida);
  return copetesDe(id).filter((c) => c.precio === Number(precio) && (!m || m.startsWith(plano(c.medida))));
}

/** ¿Tiene ese modelo piezas en oferta en esa medida («Queen 1,60x1,90 M» o «Queen»)? Sin medida, ¿tiene alguna? */
export function hayOfertaEn(id, medida = '') {
  const m = plano(medida);
  return ofertasDe(id).some((o) => !m || m.startsWith(plano(o.medida)));
}

/** «gris 01 en terciopelo / fucsia en terciopelo», con la nota de la pieza si la tiene. */
export function describirPiezas(piezas) {
  return piezas.map((o) => `${[o.color, o.tela].filter(Boolean).join(' en ')}${o.nota ? ` (${o.nota})` : ''}`).join(' / ');
}

const conPuntos = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); // 1060 → «1.060», como miles() de catalogo.js

/**
 * «🏷️ En stock con descuento: Queen gris 02 en chenille paño / gris oscuro en lino, a REF 420 (antes REF 520).» Las piezas
 * del mismo precio van juntas. Con `medida` («Queen 1,60x1,90 M»), solo las de esa medida si las hay; si no, todas las
 * del modelo. '' si el modelo no tiene piezas en oferta.
 */
export function ofertasDelModelo(id, medida = '') {
  const todas = ofertasDe(id);
  const m = plano(medida);
  const deEsaMedida = m ? todas.filter((o) => m.startsWith(plano(o.medida))) : [];
  const grupos = new Map();
  for (const o of deEsaMedida.length ? deEsaMedida : todas) {
    const clave = `${o.medida}|${o.antes}|${o.ahora}`;
    if (!grupos.has(clave)) grupos.set(clave, []);
    grupos.get(clave).push(o);
  }
  if (!grupos.size) return '';
  const lista = [...grupos.values()]
    .map((g) => `${g[0].medida} ${describirPiezas(g)}, a REF ${conPuntos(g[0].ahora)} (antes REF ${conPuntos(g[0].antes)})`);
  return `${PROMO?.tipo === 'black-friday' ? '🖤 En stock con Black Friday' : '🏷️ En stock con descuento'}: ${lista.join('; ')}.`;
}

const linea = (o) => `- ${o.id ? `[${o.id}] ` : ''}${o.modelo} · ${o.medida} · ${describirPiezas([o])}: REF ${o.antes} → REF ${o.ahora}`
  + ` (ahorra REF ${o.antes - o.ahora})`
  + `${o.id ? '' : ' (no está en el CATÁLOGO: solo existe esta pieza; no la pongas en "productos")'}`;

/** La sección PROMOCIÓN VIGENTE del Black Friday. */
function blackFridayParaPrompt(p) {
  if (!p.ofertas.length) {
    return `${encabezadoBlackFriday(p)}
Todavía no tienes la lista de las piezas en stock ni de los best seller: si preguntan cuáles son, dile que una asesora
le muestra lo que hay disponible ahora mismo (deriva, área home, con lo que busca en el resumen). No nombres piezas.
Cómo usarlo:
${reglasBlackFriday(p)}
- Precios: da SIEMPRE el precio del CATÁLOGO y di qué descuento le toca: ${p.personalizado} % si se fabrica a pedido,
  ${p.stock} % si es una pieza en stock. NO calcules tú el precio con descuento, el ahorro ni un total con descuento (el
  sistema no los conoce y saldrían mal): el monto final con el Black Friday se lo confirma una asesora al apartar.
- En "oferta", siempre 0.`;
  }
  return `${encabezadoBlackFriday(p)}
LA COLECCIÓN EN STOCK DEL BLACK FRIDAY (${p.ofertas.length} camas ya fabricadas, cada una única, en la medida, el color y
la tela que se indican; precio normal → precio Black Friday, y lo que se ahorra):
${p.ofertas.map(linea).join('\n')}
Fuera de esta lista no hay piezas en stock: todo lo demás (los otros modelos y medidas, y todos los sofás, mesas y puffs)
se fabrica a pedido y lleva el ${p.personalizado} %, no el ${p.stock} %. Si pregunta si un modelo es best seller, una asesora le
confirma si entra en el ${p.stock} %.
Cómo usarlo:
${reglasBlackFriday(p)}
- «Ya fabricada» NO quiere decir entrega inmediata: nunca escribas «entrega inmediata», «lista para entregar» ni «te la
  llevas hoy»; di que está en stock y que la entrega la coordina una asesora.
- Si pregunta qué hay en stock o qué tienen en el Black Friday, nombra 2 o 3 piezas de la lista que le sirvan (por su
  medida, si la dijo), cada una con su medida, color, tela, su precio Black Friday y su precio de antes (por ejemplo:
  «la Hamburgo Queen gris 02 en chenille paño, a REF 745 en vez de REF 1.060: ahorras REF 315»), y dile que en la web
  están todas con sus fotos (el enlace lo agrega el sistema). No marques vitrina para eso.
- Si pregunta por un modelo que tiene piezas en la lista, dale su precio del CATÁLOGO a pedido (con el
  ${p.personalizado} % del Black Friday si se fabrica) y cuéntale también de la pieza en stock, con su medida, color, tela
  y precio Black Friday. Si pide una medida que no está en stock, dile cuáles sí lo están.
- Precios de las piezas en stock: los de la lista, tal cual (el precio Black Friday, el de antes y el ahorro). Para lo
  que se fabrica a pedido, da el precio del CATÁLOGO y di que lleva ${p.personalizado} % off: NO calcules tú ese precio con
  descuento ni un total con descuento (saldría mal): el monto final se lo confirma una asesora al apartar.
- Para que la tarjeta muestre la pieza en stock, pon el modelo en "productos" con la medida de esa pieza y en "oferta" su
  precio Black Friday (por ejemplo 745). Las piezas sin número entre corchetes (Zoe, Nube, Toledo y Lyon) no están en el
  CATÁLOGO: nómbralas con su precio, pero no las pongas en "productos". En cualquier otro caso, oferta = 0.
- Las piezas en stock van tal cual: no se cambian de tela, color ni box (si quiere otra cosa, es un pedido personalizado
  con el ${p.personalizado} %). Describe cada pieza SOLO con lo que dice su renglón: el box solo lo nombras en las que
  lo dicen entre paréntesis (no se lo atribuyas a otra pieza del mismo modelo). Las únicas piezas con un box nombrado
  son: ${p.ofertas.filter((o) => o.nota).map((o) => `${o.modelo} ${o.medida} ${o.color}${o.tela ? ` en ${o.tela}` : ''} (${o.nota})`).join('; ')}.
  Ninguna otra lo trae: por ejemplo, las Manila Queen NO traen box nube. Copia el ahorro de su renglón, nunca otro
  número. Si preguntan cuáles son los best seller, una asesora le confirma cuáles entran.
- Cada pieza es única y se venden rápido: si quiere una, ofrécele que una asesora le confirme que sigue disponible y se
  la aparte (derivar, área home, con «Black Friday», la pieza y su precio Black Friday en el resumen).`;
}

const encabezadoBlackFriday = (p) => `PROMOCIÓN VIGENTE: BLACK FRIDAY DEKOG (del jueves 26 al lunes 30 de noviembre de 2026: era hasta el sábado 28 y se
  EXTENDIÓ hasta el lunes 30)
- ${p.stock} % off en TODO nuestro stock (piezas ya fabricadas, hasta agotar existencia) y en nuestros best seller.
- ${p.personalizado} % off en pedidos personalizados: lo que se fabrica a pedido, cualquier modelo del CATÁLOGO en la
  medida, la tela y el color que el cliente elija (también los diseños a la medida).
- Termina el lunes 30 de noviembre a la medianoche: después vuelven los precios normales. Si preguntan hasta cuándo,
  di que se extendió hasta el lunes 30.`;

const reglasBlackFriday = (p) => `- Es lo más importante de estos días. Si preguntan por promociones, descuentos, ofertas, Black Friday o por un precio,
  cuéntalo con entusiasmo y elegancia (por ejemplo: «¡y estás de suerte: es Black Friday en Dekog! ✨»), en una o dos
  frases, sin exagerar ni repetirlo en cada mensaje: a cada cliente nuevo el sistema ya le manda un mensaje con él.
- Si quiere aprovecharlo, ofrécele que una asesora se lo confirme y se lo aparte con el 50 % de anticipo antes del
  lunes (derivar, área home, con «Black Friday» y el modelo en el resumen).
- No prometas entrega inmediata ni plazos, tampoco de las piezas en stock: el día de la entrega lo coordina una asesora.
- El enlace del Black Friday lo agrega el sistema cuando preguntan por las ofertas: no lo escribas tú.`;

/** La sección PROMOCIÓN VIGENTE del prompt (vacía si no hay promo). */
export function promoParaPrompt() {
  if (!PROMO) return '';
  if (PROMO.tipo === 'black-friday') return blackFridayParaPrompt(PROMO);
  return stockParaPrompt(PROMO);
}

/**
 * La sección PROMOCIÓN VIGENTE de una promo de stock (octubre y diciembre): SOLO las piezas ya fabricadas de la lista; lo
 * que se fabrica a pedido va al precio del catálogo. Con las reglas que dejó el Black Friday: el ahorro de cada renglón,
 * nada de «entrega inmediata», el box solo en las piezas que lo dicen y la tarjeta de la pieza.
 */
function stockParaPrompt(p) {
  const conBox = p.ofertas.filter((o) => o.nota)
    .map((o) => `${o.modelo} ${o.medida} ${o.color}${o.tela ? ` en ${o.tela}` : ''} (${o.nota})`).join('; ');
  const fuera = [...new Set(p.ofertas.filter((o) => !o.id).map((o) => o.modelo))].join(', ');
  const copetes = p.copetes.length ? `
Copetes (solo el cabecero, sin la base) en stock, a este precio:
${p.copetes.map((c) => `- [${c.id}] ${c.modelo} · ${c.medida} · ${describirPiezas([c])}: REF ${c.precio}`).join('\n')}` : '';
  const nombre = p.nombre ?? 'catálogo de ofertas «Mobiliario en stock» de Dekog';
  return `PROMOCIÓN VIGENTE: ${nombre.toUpperCase()} (${p.titulo}; ${(p.dias ?? p.cierre ?? '').toLowerCase()} o
  hasta agotar existencia)
- ${p.hasta} % de descuento en TODO nuestro mobiliario en stock: las piezas ya fabricadas de la lista de abajo, cada una
  única, en la medida, el color y la tela que se indican. Su precio de oferta ya tiene el descuento.
- SOLO esas piezas. Los pedidos personalizados (lo que se fabrica a pedido, desde cero: cualquier modelo del CATÁLOGO en
  otra medida, color, tela o box, y los diseños a la medida) NO tienen descuento: van al precio del CATÁLOGO.
- Al terminar vuelven los precios normales. Fuera de esta lista no hay piezas en stock ni otros descuentos.
LAS PIEZAS EN STOCK (${p.ofertas.length} camas; precio normal → precio de oferta, y lo que se ahorra):
${p.ofertas.map(linea).join('\n')}${copetes}
Cómo usarla:
- Es lo más importante de este mes. Si preguntan por promociones, descuentos, ofertas, el catálogo de ofertas o por algo
  en stock, cuéntalo con entusiasmo y elegancia (por ejemplo: «¡y estás de suerte: este mes tenemos ${p.hasta} % de
  descuento en nuestro mobiliario en stock! ✨»), en una o dos frases, sin repetirlo en cada mensaje: a cada cliente
  nuevo el sistema ya le manda un mensaje con ella.
- El catálogo de ofertas (todas las piezas con sus fotos y precios) es un enlace que agrega el sistema al final de tu
  mensaje la primera vez y cuando el cliente lo vuelve a pedir: no lo escribas tú. Si ya está en uno de tus mensajes
  anteriores y no lo vuelve a pedir, no digas que va abajo: dile que es el que le pasaste más arriba. Si lo vuelve a
  pedir o no le abre, nómbralo «el catálogo de ofertas» (por ejemplo: «aquí tienes otra vez el catálogo de ofertas 👇»).
- Si pide ver lo que está en oferta o en stock (por ejemplo, «¿qué camas tienen en oferta?»), no marques vitrina: nombra
  2 o 3 piezas de la lista que le sirvan (por su medida, si la dijo), cada una con su medida, color, tela, su precio de
  oferta y el de antes (por ejemplo: «la Hamburgo Queen gris 02 en chenille paño, a REF 850 en vez de REF 1.060:
  ahorras REF 210»), y ponlas en "productos" con su oferta.
- Si pregunta por un modelo que tiene piezas en la lista, da su precio del CATÁLOGO a pedido (sin descuento) y cuéntale
  también de la pieza en stock, con su medida, color, tela y precio de oferta. Si pide una medida que no está en stock,
  dile cuáles sí lo están.
- Precios de las piezas: los de la lista, tal cual (el de oferta, el de antes y el ahorro de su renglón, nunca otro
  número). No calcules otros montos ni porcentajes.
- Para que la tarjeta muestre la pieza en stock, pon el modelo en "productos" con la medida de esa pieza y en "oferta" su
  precio de oferta (por ejemplo 850).${fuera ? ` Las piezas sin número entre corchetes (${fuera}) no están en el CATÁLOGO:
  nómbralas con su precio, pero no las pongas en "productos".` : ''} En cualquier otro caso, oferta = 0.
- Describe cada pieza SOLO con lo que dice su renglón.${conBox ? ` Las únicas con un box nombrado son: ${conBox}. Ninguna otra
  lo trae (por ejemplo, las Manila Queen NO traen box nube).` : ''} Las piezas van tal cual: no se cambian de tela,
  color ni box (si quiere otra cosa, es un pedido personalizado, al precio del catálogo).
- «Ya fabricada» NO quiere decir entrega inmediata: nunca escribas «entrega inmediata», «lista para entregar» ni «te la
  llevas hoy»; di que está en stock y que el día de la entrega lo coordina una asesora.
- Cada pieza es única y se venden rápido: si quiere una, ofrécele que una asesora le confirme que sigue disponible y se
  la aparte con el 50 % de anticipo (derivar, área home, con «${nombre}», la pieza y su precio de oferta en el resumen).`;
}

/** El cliente pregunta por ofertas, descuentos o promociones (o pide el catálogo de ofertas). */
export function pideOfertas(texto) {
  return /\b(ofertas?|promos?|promoci[oó]n(es)?|descuentos?|rebajas?|liquidaci[oó]n|stock|black\s*friday|viernes\s+negro)\b/i.test(texto ?? '');
}

/**
 * «El catálogo de ofertas», dicho de cualquier forma: «de las ofertas», «de la promo», «con las ofertas», «de productos en
 * oferta», «en descuento», «de stock». No es «el catálogo» a secas ni el de camas o el de mobiliario. Vale para lo que
 * escribe el cliente (pideCatalogoDeOfertas) y para lo que escribe la IA (chat.js agrega el enlace).
 */
export const CATALOGO_DE_OFERTAS = /cat[aá]logos?\s+(?:(?:de|del|con|en)\s+)?(?:(?:la|las|los|el)\s+)?(?:(?:productos|piezas|camas|muebles|modelos|mobiliario)\s+(?:en|de|con)\s+(?:(?:la|las|los|el)\s+)?)?(?:ofertas?|promos?|promoci[oó]n(?:es)?|descuentos?|rebajas?|liquidaci[oó]n|stock)\b/i;

/** «El catálogo de ofertas»: no es el catálogo de camas ni el de mobiliario. */
export function pideCatalogoDeOfertas(texto) {
  return CATALOGO_DE_OFERTAS.test(texto ?? '');
}

// ── El mensaje de la promo que va después de la bienvenida (una vez por cliente y por promo) ──────────────────────
const PIE = 'Si te gusta alguna, escríbeme su nombre y te ayudo 💛';

/** «🛏️ *33 camas en stock* con precio Black Friday: desde *REF 340* y ahorros de hasta *REF 330*.» */
const coleccionEnStock = (p, n) => `🛏️ ${n(`${p.ofertas.length} camas en stock`)} con precio Black Friday: desde ${
  n(`REF ${conPuntos(Math.min(...p.ofertas.map((o) => o.ahora)))}`)} y ahorros de hasta ${
  n(`REF ${conPuntos(Math.max(...p.ofertas.map((o) => o.antes - o.ahora)))}`)}.`;

/** El Black Friday en WhatsApp e Instagram: lo primero que recibe cada cliente esos días. `formato`: *negritas* de WhatsApp. */
export function textoBlackFriday(p, { formato = false, conEnlace = false } = {}) {
  const n = (t) => (formato ? `*${t}*` : t);
  return [
    `🖤✨ ${n('BLACK FRIDAY DEKOG')} ✨🖤`,
    `${n('¡Lo extendimos hasta el lunes!')} Llévate a casa el diseño que soñabas.`,
    '',
    `🔥 ${n(`${p.stock} % OFF`)} en todo nuestro stock y en nuestros best seller`,
    `🛋️ ${n(`${p.personalizado} % OFF`)} en pedidos personalizados, hechos a tu medida`,
    ...(p.ofertas.length ? ['', coleccionEnStock(p, n)] : []),
    '',
    `⏳ Solo ${p.cierre.replace(/(?:lunes|sábado) [0-9]+ de noviembre/, (d) => n(d))}.`,
    '',
    conEnlace ? `Mira el Black Friday y la colección en stock aquí 👇\n${p.enlace}\n\nEscríbeme el modelo que te enamoró y te ayudo a apartarlo 💛`
      : `Toca «${p.boton}» para verlas todas con sus fotos, o escríbeme el modelo que te enamoró: te ayudo a apartarlo 💛`,
  ].join('\n');
}

/**
 * Una promo de stock en WhatsApp e Instagram: lo primero que recibe cada cliente (como el Black Friday). Con `nombre`
 * (diciembre) el mensaje del Black Friday con sus cifras; sin él (la de octubre), el de entonces.
 */
export function textoDeStock(p, { formato = false, conEnlace = false } = {}) {
  const n = (t) => (formato ? `*${t}*` : t);
  const desde = Math.min(...p.ofertas.map((o) => o.ahora));
  const ahorro = Math.max(...p.ofertas.map((o) => o.antes - o.ahora));
  return [
    `🎄✨ ${n(`${p.nombre.toUpperCase()} · DEKOG`)} ✨🎄`,
    `${n(p.hastaCorto.charAt(0).toUpperCase() + p.hastaCorto.slice(1))}, nuestro mobiliario en stock con descuento.`,
    '',
    `🔥 ${n(`${p.hasta} % OFF`)} en todas nuestras camas ya fabricadas`,
    `🛏️ ${n(`${p.ofertas.length} camas en stock`)}: desde ${n(`REF ${conPuntos(desde)}`)} y ahorros de hasta ${n(`REF ${conPuntos(ahorro)}`)}`,
    '',
    `⏳ ${p.cierre.charAt(0).toUpperCase() + p.cierre.slice(1).replace(/\d+ de \w+/, (d) => n(d))} o hasta agotar existencia.`,
    'No aplica a pedidos personalizados.',
    '',
    conEnlace ? `Mira el catálogo de ofertas aquí 👇\n${p.enlace}\n\nEscríbeme el modelo que te enamoró y te ayudo a apartarlo 💛`
      : `Toca «${p.boton}» para verlas todas con sus fotos, o escríbeme el modelo que te enamoró: te ayudo a apartarlo 💛`,
  ].join('\n');
}

/** WhatsApp: la imagen arriba, el texto y el botón «Ver ofertas» (1 mensaje del cupo). */
export function promoParaWhatsapp(p = promoActiva()) {
  if (p.tipo === 'black-friday') {
    return {
      type: 'interactive',
      interactive: {
        type: 'cta_url',
        header: { type: 'image', image: { link: p.imagen } },
        body: { text: textoBlackFriday(p, { formato: true }) },
        footer: { text: `${p.dias} · Dekog Home` },
        action: { name: 'cta_url', parameters: { display_text: p.boton, url: p.enlace } },
      },
    };
  }
  if (p.nombre) {
    return {
      type: 'interactive',
      interactive: {
        type: 'cta_url',
        header: { type: 'image', image: { link: p.imagen } },
        body: { text: textoDeStock(p, { formato: true }) },
        footer: { text: `${p.dias} · Dekog Home` },
        action: { name: 'cta_url', parameters: { display_text: p.boton, url: p.enlace } },
      },
    };
  }
  return {
    type: 'interactive',
    interactive: {
      type: 'cta_url',
      header: { type: 'image', image: { link: p.imagen } },
      body: { text: `🏷️ *¡Tenemos promo!* ${p.titulo.replace(/^Hasta (\d+ %) de descuento/, 'Hasta *$1 de descuento*')}: camas ya fabricadas, a precio especial.\n\nToca «Ver ofertas» para ver todos los modelos con sus medidas y precios. ${PIE}` },
      footer: { text: 'Hasta agotar existencia' },
      action: { name: 'cta_url', parameters: { display_text: 'Ver ofertas', url: p.enlace } },
    },
  };
}

/** WhatsApp, si Meta rechaza el botón: la imagen con el texto y el enlace de pie de foto. */
export function promoParaWhatsappSinBoton(p = promoActiva()) {
  return { type: 'image', image: { link: p.imagen, caption: textoDeLaPromo(p, { formato: true }) } };
}

/** El texto de la promo con el enlace (Instagram, y el respaldo de WhatsApp). */
export function textoDeLaPromo(p = promoActiva(), { formato = false } = {}) {
  if (p.tipo === 'black-friday') return textoBlackFriday(p, { formato, conEnlace: true });
  if (p.nombre) return textoDeStock(p, { formato, conEnlace: true });
  const titulo = formato ? p.titulo.replace(/^Hasta (\d+ %) de descuento/, 'Hasta *$1 de descuento*') : p.titulo;
  return `🏷️ ${formato ? '*¡Tenemos promo!*' : '¡Tenemos promo!'} ${titulo}: camas ya fabricadas, a precio especial (hasta agotar existencia).\n\n`
    + `Mira todas las ofertas aquí 👇\n${p.enlace}\n\n${PIE}`; // el enlace solo en su línea (Instagram, 21-oct)
}
