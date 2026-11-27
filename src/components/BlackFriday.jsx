import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import '@fontsource-variable/bodoni-moda';
import '@fontsource-variable/bodoni-moda/opsz-italic.css';
import Imagen from './Imagen';
import { IconoWhatsapp } from './asistente/comun';
import { propsWhatsapp } from '../utils/whatsapp';
import { EXPO } from '../lib/movimiento';
import { PROMO, promoEnFechas } from '../../asistente/src/lib/promo.js';

/**
 * Black Friday 2026 (26 al 28-nov) en la portada, entre el carrusel y el catálogo: el mismo arte que el flyer que manda el
 * asistente (dorado sobre negro, Bodoni), la cuenta regresiva hasta el sábado a la medianoche (hora de Venezuela) y las
 * dos ofertas. Solo existe mientras PROMO sea el Black Friday y esté en sus fechas: al terminar, desaparece sola.
 * dekog.net/?black-friday baja directo aquí (el botón del mensaje del asistente; Home.jsx).
 */
export const BLACK_FRIDAY = PROMO && PROMO.tipo === 'black-friday' ? PROMO : null;

const ORO = {
  backgroundImage: 'linear-gradient(100deg, #a67c2e 0%, #f3dfa2 22%, #c9a24b 44%, #fff1c4 58%, #b88a36 78%, #e9cf88 100%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
};
const BODONI = { fontFamily: "'Bodoni Moda Variable', 'Playfair Display Variable', serif" };
const dos = (n) => String(n).padStart(2, '0');

/** Lo que falta para que termine, cada segundo (null cuando ya terminó). */
function useFalta(fin) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, []);
  const ms = fin - ahora;
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  return { dias: Math.floor(s / 86400), horas: Math.floor((s % 86400) / 3600), minutos: Math.floor((s % 3600) / 60), segundos: s % 60 };
}

function Cifra({ valor, nombre }) {
  return (
    <div className="flex w-[66px] flex-col items-center rounded-xl border border-[#d6b46a]/35 bg-white/[0.04] py-2.5 backdrop-blur-sm sm:w-[84px] sm:py-3">
      <span className="text-[26px] font-semibold tabular-nums leading-none text-[#f4f0ec] sm:text-[34px]" aria-hidden="true">{dos(valor)}</span>
      <span className="mt-1.5 text-[8.5px] font-semibold uppercase tracking-[0.22em] text-[#e5cf95] sm:text-[9.5px]">{nombre}</span>
    </div>
  );
}

function Oferta({ porcentaje, rotulo, texto }) {
  return (
    <div className="min-w-0 flex-1 px-3 sm:px-6">
      <p className="whitespace-nowrap leading-none" style={{ ...BODONI, ...ORO }}>
        <span className="text-[68px] font-extrabold sm:text-[92px]">{porcentaje}%</span>
        <span className="ml-1 text-[24px] font-bold tracking-wide sm:text-[32px]">OFF</span>
      </p>
      <p className="mt-3 text-[9.5px] font-semibold uppercase tracking-[0.28em] text-[#e5cf95] sm:text-[11px]">{rotulo}</p>
      <p className="mt-1.5 text-[14px] font-medium leading-snug text-[#f4f0ec] sm:text-[17px]">{texto}</p>
    </div>
  );
}

const DORADO = 'linear-gradient(100deg, #c9a24b, #f3dfa2 45%, #d6b46a)';
const conRef = (n) => `REF ${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
const MEDIDAS = ['Individual', 'Matrimonial', 'Queen', 'King'];
const VISIBLES = 8; // en el teléfono, 4 filas; «Ver todas» muestra el resto

/** Una pieza en stock: la foto del PDF, el precio de antes tachado, el del Black Friday, el ahorro y «La quiero». */
function Pieza({ o, porcentaje }) {
  const tela = [o.color, o.tela].filter(Boolean).join(' en ');
  const texto = `Hola, quiero la ${o.modelo} ${o.medida} ${tela}${o.nota ? ` (${o.nota})` : ''} del Black Friday, a ${conRef(o.ahora)} 🖤`;
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#d6b46a]/30 bg-[#12100d] text-left shadow-[0_24px_50px_-32px_rgba(214,180,106,.55)]">
      <div className="relative bg-white">
        <img src={o.foto} alt={`Cama ${o.modelo} ${o.medida}, ${tela}`} width="720" height="540" loading="lazy" decoding="async"
          className="block h-auto w-full" />
        <span className="absolute left-2 top-2 rounded-full px-2 py-[3px] text-[10px] font-extrabold tracking-[0.08em] text-[#1a1408] shadow sm:text-[11px]"
          style={{ backgroundImage: DORADO }}>-{porcentaje}%</span>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#e5cf95]/80 sm:text-[10px]">{o.medida}</p>
        <h4 className="mt-0.5 break-words text-[21px] font-bold leading-tight sm:text-[25px]" style={{ ...BODONI, ...ORO }}>{o.modelo}</h4>
        <p className="mt-1 text-[11.5px] leading-snug text-[#f4f0ec]/70 first-letter:uppercase sm:text-[13px]">
          {tela}{o.nota ? `, ${o.nota}` : ''}
        </p>
        {o.fotoNota && <p className="mt-1 text-[10.5px] italic leading-snug text-[#e5cf95]/75 sm:text-[11.5px]">{o.fotoNota}</p>}
        <div className="mt-auto pt-3">
          <p className="text-[11px] text-[#f4f0ec]/45 line-through sm:text-[12px]">{conRef(o.antes)}</p>
          <p className="text-[19px] font-bold leading-none tabular-nums text-[#f3dfa2] sm:text-[23px]">{conRef(o.ahora)}</p>
          <p className="mt-1.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#e5cf95] sm:text-[10.5px]">Ahorras {conRef(o.antes - o.ahora)}</p>
          <a {...propsWhatsapp(texto)} aria-label={`La quiero: ${o.modelo} ${o.medida} ${tela}`}
            className="mt-3 flex min-h-[42px] items-center justify-center gap-1.5 rounded-full text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#1a1408] transition active:scale-[0.98] sm:text-[11px]"
            style={{ backgroundImage: DORADO }}>
            <IconoWhatsapp size={14} />
            La quiero
          </a>
        </div>
      </div>
    </article>
  );
}

/** «La colección en stock»: las piezas del PDF del Black Friday, por medida. */
function Coleccion({ piezas, porcentaje }) {
  const [medida, setMedida] = useState('');
  const [todas, setTodas] = useState(false);
  const filtradas = medida ? piezas.filter((o) => o.medida === medida) : piezas;
  const vistas = todas ? filtradas : filtradas.slice(0, VISIBLES);
  const opciones = [['', 'Todas', piezas.length], ...MEDIDAS.map((m) => [m, m, piezas.filter((o) => o.medida === m).length])]
    .filter(([, , n]) => n > 0);
  return (
    <div id="black-friday-stock" className="mt-20 w-full max-w-[1120px] px-2 sm:mt-24 sm:px-0" style={{ scrollMarginTop: 72 }}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#e5cf95] sm:text-[12px] sm:tracking-[0.45em]">Solo en stock · hasta agotar existencia</p>
      <h3 className="mt-3 text-[clamp(30px,9vw,40px)] font-semibold italic leading-tight sm:text-[54px]" style={{ ...BODONI, ...ORO }}>
        La colección en stock
      </h3>
      <p className="mx-auto mt-3 max-w-[560px] text-[13.5px] leading-relaxed text-[#f4f0ec]/75 sm:text-[15px]">
        {piezas.length} camas ya fabricadas, cada una única, con el {porcentaje}&nbsp;% del Black Friday ya aplicado.
      </p>
      <div className="mx-auto mt-7 flex max-w-full flex-wrap justify-center gap-2" role="group" aria-label="Filtrar por medida">
        {opciones.map(([valor, nombre, n]) => {
          const activa = medida === valor;
          return (
            <button key={nombre} type="button" aria-pressed={activa} onClick={() => { setMedida(valor); setTodas(false); }}
              className={`min-h-[40px] rounded-full border px-4 text-[10.5px] font-bold uppercase tracking-[0.16em] transition sm:text-[11px] ${activa
                ? 'border-transparent text-[#1a1408]' : 'border-[#d6b46a]/45 text-[#f3dfa2] hover:bg-white/[0.06]'}`}
              style={activa ? { backgroundImage: DORADO } : undefined}>
              {nombre} <span className={activa ? 'opacity-70' : 'text-[#e5cf95]/60'}>· {n}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-7 grid grid-cols-2 gap-2.5 sm:mt-9 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
        {vistas.map((o) => <Pieza key={o.foto} o={o} porcentaje={porcentaje} />)}
      </div>
      {filtradas.length > VISIBLES && (
        <button type="button" onClick={() => setTodas((t) => !t)}
          className="mx-auto mt-8 flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#d6b46a]/60 px-7 text-[11px] font-bold uppercase tracking-[0.2em] text-[#f3dfa2] transition hover:bg-white/[0.06] active:scale-[0.98]">
          {todas ? 'Ver menos' : `Ver las ${filtradas.length} piezas`}
          <ArrowDown className={`h-4 w-4 transition ${todas ? 'rotate-180' : ''}`} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
      <p className="mx-auto mt-6 max-w-[560px] text-[12px] leading-relaxed text-[#f4f0ec]/55 sm:text-[13px]">
        Cada pieza es única: una asesora te confirma la disponibilidad y te la aparta con el 50 % de anticipo.
      </p>
    </div>
  );
}

function SeccionBlackFriday({ promo, onVerCatalogo }) {
  const falta = useFalta(promo.fin);
  if (!falta || !promoEnFechas(promo)) return null;
  const aparece = (retraso) => ({
    initial: { opacity: 0, y: 26 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '0px 0px -10% 0px' },
    transition: { duration: 0.9, ease: EXPO, delay: retraso },
  });
  return (
    <section id="black-friday" aria-labelledby="black-friday-titulo" className="relative overflow-hidden bg-[#080706] text-[#f4f0ec]" style={{ scrollMarginTop: 0 }}>
      <Imagen src="/muebles/nueva-coleccion/viena.jpg" alt="" sizes="100vw" loading="lazy"
        className="absolute inset-0 h-full w-full object-cover opacity-[0.28] [filter:saturate(.8)]" />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(8,7,6,.94) 0%, rgba(8,7,6,.7) 45%, rgba(8,7,6,.95) 100%), radial-gradient(90% 60% at 50% 25%, rgba(201,162,75,.16), transparent 65%)' }} />
      <div className="pointer-events-none absolute inset-3 border border-[#d6b46a]/40 sm:inset-6" aria-hidden="true">
        <div className="absolute inset-2 border border-[#d6b46a]/15" />
      </div>

      <div className="contenedor relative flex flex-col items-center px-2 py-20 text-center sm:py-28">
        <motion.p {...aparece(0)} className="text-[10.5px] font-semibold uppercase tracking-[0.5em] text-[#e5cf95] sm:text-[12px]">
          Dekog Home · 26 · 27 · 28 Nov
        </motion.p>
        <motion.h2 {...aparece(0.08)} id="black-friday-titulo" className="mt-5 leading-[0.9]" style={BODONI}>
          <span className="block text-[clamp(46px,16vw,66px)] font-medium italic sm:text-[96px]" style={ORO}>Black</span>
          <span className="block text-[clamp(56px,20vw,84px)] font-extrabold tracking-[0.02em] sm:text-[140px]" style={ORO}>FRIDAY</span>
        </motion.h2>
        <motion.p {...aparece(0.16)} className="mt-6 flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.45em] sm:gap-5 sm:text-[15px]">
          <i className="block h-px w-10 bg-gradient-to-r from-transparent to-[#d6b46a] sm:w-20" aria-hidden="true" />
          72 horas off
          <i className="block h-px w-10 bg-gradient-to-l from-transparent to-[#d6b46a] sm:w-20" aria-hidden="true" />
        </motion.p>

        {/* En el teléfono, una oferta debajo de la otra (lado a lado no caben a 320-360 px); desde la tablet, lado a lado. */}
        <motion.div {...aparece(0.24)} className="mt-10 flex w-full max-w-[720px] flex-col items-center gap-7 sm:mt-12 sm:flex-row sm:items-start sm:gap-0">
          <Oferta porcentaje={promo.stock} rotulo="Stock + best seller" texto="En todo nuestro stock" />
          <span className="h-px w-24 bg-[#d6b46a]/50 sm:mt-2 sm:h-auto sm:w-px sm:self-stretch sm:bg-[#d6b46a]/40" aria-hidden="true" />
          <Oferta porcentaje={promo.personalizado} rotulo="A tu medida" texto="En pedidos personalizados" />
        </motion.div>

        <motion.div {...aparece(0.32)} className="mt-12">
          <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-[#e5cf95]/80 sm:text-[11px]">Termina en</p>
          <div className="mt-3 flex gap-2 sm:gap-3" role="timer" aria-live="off"
            aria-label={`Termina en ${falta.dias} días, ${falta.horas} horas y ${falta.minutos} minutos`}>
            <Cifra valor={falta.dias} nombre="Días" />
            <Cifra valor={falta.horas} nombre="Horas" />
            <Cifra valor={falta.minutos} nombre="Min" />
            <Cifra valor={falta.segundos} nombre="Seg" />
          </div>
          <p className="mt-4 text-[13px] text-[#f4f0ec]/75 sm:text-[14px]">Solo hasta el <b className="font-semibold text-[#f3dfa2]">sábado 28 de noviembre</b></p>
        </motion.div>

        <motion.div {...aparece(0.4)} className="mt-10 flex w-full max-w-[520px] flex-col gap-3 sm:flex-row">
          {/* Con la colección en stock, el botón baja a ella; sin ella, al catálogo (justo debajo de la sección). */}
          <button type="button"
            onClick={promo.ofertas.length
              ? () => document.getElementById('black-friday-stock')?.scrollIntoView({ behavior: 'smooth' })
              : onVerCatalogo}
            className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full px-6 text-[11px] font-bold uppercase tracking-[0.22em] text-[#1a1408] shadow-[0_10px_40px_-12px_rgba(214,180,106,.7)] transition active:scale-[0.98]"
            style={{ backgroundImage: DORADO }}>
            {promo.ofertas.length ? 'Ver la colección' : 'Ver el catálogo'}
            <ArrowDown className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
          <a {...propsWhatsapp('Hola, quiero aprovechar el Black Friday de Dekog 🖤')}
            className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full border border-[#d6b46a]/60 px-6 text-[11px] font-bold uppercase tracking-[0.22em] text-[#f3dfa2] transition hover:bg-white/[0.06] active:scale-[0.98]">
            <IconoWhatsapp size={16} />
            Apartar el mío
          </a>
        </motion.div>

        {promo.ofertas.length > 0 && <Coleccion piezas={promo.ofertas} porcentaje={promo.stock} />}
      </div>
    </section>
  );
}

export default function BlackFriday(props) {
  return BLACK_FRIDAY ? <SeccionBlackFriday promo={BLACK_FRIDAY} {...props} /> : null;
}
