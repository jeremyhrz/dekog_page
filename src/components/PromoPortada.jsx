import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import '@fontsource-variable/playfair-display/wght-italic.css';
import { IconoWhatsapp } from './asistente/comun';
import { propsWhatsapp } from '../utils/whatsapp';
import { EXPO } from '../lib/movimiento';
import { PROMO, promoEnFechas } from '../../asistente/src/lib/promo.js';

/**
 * Sección de promoción en la portada (asistente/src/lib/promo.js → PROMO y PROMO.web), entre el carrusel y el
 * catálogo. Lee la configuración de `PROMO.web` (Black Friday, Ofertas de diciembre o cualquier promo futura):
 * fondo papel con brillo champán y doble filete dorado, Playfair (la letra de los títulos, con números de altura
 * pareja), título en tinta y oro viejo, sello, ofertas (una o varias) con aclaración opcional, cuenta regresiva,
 * botones negros redondeados de la web, enlace al catálogo completo (/ofertas) y la colección en stock con tarjetas
 * como las del catálogo. Solo existe mientras PROMO exista y esté en sus fechas: al terminar, desaparece sola.
 */

// Oro viejo: sobre el papel de la web el dorado claro del flyer se perdía; este se lee y sigue brillando.
const ORO = {
  backgroundImage: 'linear-gradient(100deg, #7a5a22 0%, #c9a24b 26%, #8a6a2f 48%, #d6b35e 68%, #7a5a22 100%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
};
// Números de altura pareja (Playfair trae por defecto los «antiguos», y «20%» / «30%» se leían disparejos).
const PLAYFAIR = { fontFamily: "'Playfair Display Variable', 'Playfair Display', serif", fontVariantNumeric: 'lining-nums' };
const dos = (n) => String(n).padStart(2, '0');
const conRef = (n) => `REF ${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
const MEDIDAS = ['Individual', 'Matrimonial', 'Queen', 'King'];
const VISIBLES = 8; // en el teléfono, 4 filas; «Ver las N piezas» muestra el resto
const BOTON = 'inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full px-7 text-[11px] font-bold uppercase tracking-[0.22em] transition active:scale-[0.98]';

function datosWeb(promo) {
  const w = promo.web || {};
  const bf = promo.tipo === 'black-friday';
  return {
    ancla: w.ancla ?? (bf ? 'black-friday' : 'ofertas'),
    antetitulo: w.antetitulo ?? (bf ? 'Dekog Home · Del 26 al 30 Nov' : `Dekog Home · ${promo.dias ?? promo.hastaCorto ?? 'Ofertas'}`),
    titulo: w.titulo ?? (bf ? ['Black', 'FRIDAY'] : ['Ofertas de', 'DICIEMBRE']),
    sello: w.sello ?? (bf ? 'Extendido hasta el lunes' : 'Solo mobiliario en stock'),
    ofertas: w.ofertas ?? (bf
      ? [
          { porcentaje: promo.stock, rotulo: 'Stock + best seller', texto: 'En todo nuestro stock' },
          { porcentaje: promo.personalizado, rotulo: 'A tu medida', texto: 'En pedidos personalizados' },
        ]
      : [{ porcentaje: promo.hasta, rotulo: 'Mobiliario en stock', texto: promo.titulo }]),
    aclaracion: w.aclaracion ?? '',
    whatsapp: w.whatsapp ?? `Hola, quiero aprovechar ${promo.nombre ? `las ${promo.nombre.toLowerCase()}` : 'las ofertas'} de Dekog 🏷️`,
    porcentajeColeccion: promo.stock ?? promo.hasta,
    textoPieza: bf ? 'del Black Friday' : `de las ${promo.nombre ? promo.nombre.toLowerCase() : 'ofertas de diciembre'}`,
    emoji: bf ? '🖤' : '🏷️',
    conPaginaOfertas: Boolean(promo.enlace && /\/ofertas\/?$/.test(promo.enlace)),
  };
}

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

/** ── ◆ ── : el filete con el rombo dorado que separa las partes. */
function Filete({ ancho = 'w-16 sm:w-24' }) {
  return (
    <span className="flex items-center justify-center gap-3" aria-hidden="true">
      <i className={`block h-px ${ancho} bg-gradient-to-r from-transparent to-[#b8913f]`} />
      <span className="text-[8px] text-[#b8913f]">◆</span>
      <i className={`block h-px ${ancho} bg-gradient-to-l from-transparent to-[#b8913f]`} />
    </span>
  );
}

function Cifra({ valor, nombre }) {
  return (
    <div className="flex w-[66px] flex-col items-center rounded-2xl bg-white py-3 shadow-[0_14px_30px_-22px_rgba(26,26,26,.45)] ring-1 ring-[#b8913f]/30 sm:w-[86px] sm:py-3.5">
      <span className="text-[28px] font-semibold tabular-nums leading-none text-tinta sm:text-[36px]" style={PLAYFAIR} aria-hidden="true">{dos(valor)}</span>
      <span className="mt-1.5 text-[8.5px] font-bold uppercase tracking-[0.22em] text-[#8a6a2f] sm:text-[9.5px]">{nombre}</span>
    </div>
  );
}

function Oferta({ porcentaje, rotulo, texto }) {
  return (
    <div className="min-w-0 flex-1 px-3 sm:px-6">
      <p className="whitespace-nowrap leading-none" style={{ ...PLAYFAIR, ...ORO }}>
        <span className="text-[70px] font-bold sm:text-[96px]">{porcentaje}%</span>
        <span className="ml-1 text-[24px] font-bold tracking-wide sm:text-[32px]">OFF</span>
      </p>
      <p className="mt-3 text-[9.5px] font-bold uppercase tracking-[0.3em] text-[#8a6a2f] sm:text-[11px]">{rotulo}</p>
      <p className="mt-1.5 text-[14px] font-medium leading-snug text-tinta sm:text-[17px]">{texto}</p>
    </div>
  );
}

/** Una pieza en stock, como las tarjetas del catálogo: foto del PDF, precio de antes, oferta, ahorro y «La quiero». */
function Pieza({ o, porcentaje, textoPieza, emoji }) {
  const tela = [o.color, o.tela].filter(Boolean).join(' en ');
  const texto = `Hola, quiero la ${o.modelo} ${o.medida} ${tela}${o.nota ? ` (${o.nota})` : ''} ${textoPieza}, a ${conRef(o.ahora)} ${emoji}`;
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white text-left shadow-[0_22px_44px_-32px_rgba(26,26,26,.5)] ring-1 ring-black/[0.06]">
      <div className="relative bg-white">
        <img src={o.foto} alt={`Cama ${o.modelo} ${o.medida}, ${tela}`} width="720" height="540" loading="lazy" decoding="async"
          className="block h-auto w-full" />
        <span className="absolute left-2 top-2 rounded-full bg-tinta/90 px-2.5 py-[3px] text-[10px] font-bold tracking-[0.1em] text-[#f3dfa2] shadow sm:text-[11px]">
          -{porcentaje}%
        </span>
      </div>
      <div className="flex flex-1 flex-col border-t border-black/[0.05] p-3 sm:p-4">
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-grafito/70 sm:text-[10px]">{o.medida}</p>
        <h4 className="mt-0.5 break-words text-[21px] font-semibold leading-tight text-tinta sm:text-[24px]" style={PLAYFAIR}>{o.modelo}</h4>
        <p className="mt-1 text-[11.5px] leading-snug text-grafito first-letter:uppercase sm:text-[13px]">
          {tela}{o.nota ? `, ${o.nota}` : ''}
        </p>
        {o.fotoNota && <p className="mt-1 text-[10.5px] italic leading-snug text-[#8a6a2f] sm:text-[11.5px]">{o.fotoNota}</p>}
        <div className="mt-auto pt-3">
          <p className="text-[11px] text-grafito/60 line-through sm:text-[12px]">{conRef(o.antes)}</p>
          <p className="text-[19px] font-bold leading-none tabular-nums text-tinta sm:text-[23px]">{conRef(o.ahora)}</p>
          <p className="mt-1.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#8a6a2f] sm:text-[10.5px]">Ahorras {conRef(o.antes - o.ahora)}</p>
          <a {...propsWhatsapp(texto)} aria-label={`La quiero: ${o.modelo} ${o.medida} ${tela}`}
            className="mt-3 flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-tinta text-[10.5px] font-bold uppercase tracking-[0.16em] text-papel transition hover:bg-black active:scale-[0.98] sm:text-[11px]">
            <IconoWhatsapp size={14} />
            La quiero
          </a>
        </div>
      </div>
    </article>
  );
}

/** «La colección en stock»: las piezas del PDF de la promoción, por medida. */
function Coleccion({ idStock, piezas, porcentaje, esBlackFriday, textoPieza, emoji }) {
  const [medida, setMedida] = useState('');
  const [todas, setTodas] = useState(false);
  const filtradas = medida ? piezas.filter((o) => o.medida === medida) : piezas;
  const vistas = todas ? filtradas : filtradas.slice(0, VISIBLES);
  const opciones = [['', 'Todas', piezas.length], ...MEDIDAS.map((m) => [m, m, piezas.filter((o) => o.medida === m).length])]
    .filter(([, , n]) => n > 0);
  return (
    <div id={idStock} className="mt-20 w-full max-w-[1120px] px-2 sm:mt-24 sm:px-0" style={{ scrollMarginTop: 72 }}>
      <Filete />
      <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.28em] text-[#8a6a2f] sm:text-[12px] sm:tracking-[0.45em]">Solo en stock · hasta agotar existencia</p>
      <h3 className="mt-3 text-[clamp(32px,9.5vw,42px)] italic leading-tight text-tinta sm:text-[58px]" style={PLAYFAIR}>
        La colección <span className="font-semibold" style={ORO}>en stock</span>
      </h3>
      <p className="mx-auto mt-3 max-w-[560px] text-[13.5px] leading-relaxed text-grafito sm:text-[15px]">
        {piezas.length} camas ya fabricadas, cada una única, con el {porcentaje}&nbsp;% {esBlackFriday ? 'del Black Friday' : 'de descuento'} ya aplicado.
      </p>
      <div className="mx-auto mt-7 flex max-w-full flex-wrap justify-center gap-2" role="group" aria-label="Filtrar por medida">
        {opciones.map(([valor, nombre, n]) => {
          const activa = medida === valor;
          return (
            <button key={nombre} type="button" aria-pressed={activa} onClick={() => { setMedida(valor); setTodas(false); }}
              className={`min-h-[40px] rounded-full px-4 text-[10.5px] font-bold uppercase tracking-[0.16em] transition sm:text-[11px] ${activa
                ? 'bg-tinta text-papel' : 'bg-white text-grafito ring-1 ring-black/10 hover:ring-tinta/40'}`}>
              {nombre} <span className={activa ? 'text-[#e9cf88]' : 'text-[#8a6a2f]'}>· {n}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-7 grid grid-cols-2 gap-2.5 sm:mt-9 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
        {vistas.map((o) => <Pieza key={o.foto} o={o} porcentaje={porcentaje} textoPieza={textoPieza} emoji={emoji} />)}
      </div>
      {filtradas.length > VISIBLES && (
        <button type="button" onClick={() => setTodas((t) => !t)}
          className={`${BOTON} mx-auto mt-8 flex min-h-[48px] bg-white text-tinta ring-1 ring-tinta hover:bg-tinta hover:text-papel`}>
          {todas ? 'Ver menos' : `Ver las ${filtradas.length} piezas`}
          <ArrowDown className={`h-4 w-4 transition ${todas ? 'rotate-180' : ''}`} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
      <p className="mx-auto mt-6 max-w-[560px] text-[12px] leading-relaxed text-grafito/80 sm:text-[13px]">
        Cada pieza es única: una asesora te confirma la disponibilidad y te la aparta con el 50 % de anticipo.
      </p>
    </div>
  );
}

function SeccionPromo({ promo, onVerCatalogo }) {
  const falta = useFalta(promo.fin);
  if (!falta || !promoEnFechas(promo)) return null;
  const w = datosWeb(promo);
  const idStock = `${w.ancla}-stock`;
  const aparece = (retraso) => ({
    initial: { opacity: 0, y: 26 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '0px 0px -10% 0px' },
    transition: { duration: 0.9, ease: EXPO, delay: retraso },
  });
  return (
    <section id={w.ancla} aria-labelledby={`${w.ancla}-titulo`} className="relative overflow-hidden bg-papel text-tinta" style={{ scrollMarginTop: 0 }}>
      {/* El brillo champán arriba y abajo, sobre el papel de la web. */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true"
        style={{ background: 'radial-gradient(80% 45% at 50% 0%, rgba(201,162,75,.16), transparent 70%), radial-gradient(70% 35% at 50% 100%, rgba(201,162,75,.10), transparent 70%)' }} />
      <div className="pointer-events-none absolute inset-3 border border-[#b8913f]/45 sm:inset-6" aria-hidden="true">
        <div className="absolute inset-[5px] border border-[#b8913f]/20" />
      </div>

      <div className="contenedor relative flex flex-col items-center px-2 py-20 text-center sm:py-28">
        <motion.p {...aparece(0)} className="text-[10.5px] font-bold uppercase tracking-[0.45em] text-[#8a6a2f] sm:text-[12px] sm:tracking-[0.5em]">
          {w.antetitulo}
        </motion.p>
        <motion.h2 {...aparece(0.08)} id={`${w.ancla}-titulo`} className="mt-5 max-w-full leading-[0.94]" style={PLAYFAIR}>
          <span className="block text-[clamp(36px,11vw,68px)] font-normal italic text-tinta sm:text-[88px] lg:text-[96px]">{w.titulo[0]}</span>
          <span className="block text-[clamp(36px,11.5vw,124px)] font-bold tracking-[0.02em]" style={ORO}>{w.titulo[1]}</span>
        </motion.h2>
        <motion.p {...aparece(0.16)}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-tinta px-5 py-2.5 text-[10.5px] font-bold uppercase tracking-[0.3em] text-[#f3dfa2] shadow-[0_12px_30px_-14px_rgba(26,26,26,.6)] sm:text-[12px] sm:tracking-[0.38em]">
          <span className="text-[8px]" aria-hidden="true">◆</span>
          {w.sello}
          <span className="text-[8px]" aria-hidden="true">◆</span>
        </motion.p>

        {/* Una sola oferta va centrada; varias van apiladas en teléfono y lado a lado desde tablet. */}
        <motion.div {...aparece(0.24)} className="mt-12 w-full max-w-[720px] px-4 sm:px-0">
          {w.ofertas.length === 1 ? (
            <div className="mx-auto max-w-[540px]">
              <Oferta {...w.ofertas[0]} />
            </div>
          ) : (
            <div className="flex w-full flex-col items-center gap-7 sm:flex-row sm:items-start sm:gap-0">
              {w.ofertas.map((of, i) => (
                <React.Fragment key={of.rotulo}>
                  {i > 0 && <span className="h-px w-24 bg-[#b8913f]/50 sm:mt-2 sm:h-auto sm:w-px sm:self-stretch sm:bg-[#b8913f]/40" aria-hidden="true" />}
                  <Oferta {...of} />
                </React.Fragment>
              ))}
            </div>
          )}
          {w.aclaracion && (
            <p className="mx-auto mt-6 max-w-[520px] rounded-2xl bg-white/90 px-4 py-2.5 text-[12.5px] font-medium leading-snug text-grafito ring-1 ring-[#b8913f]/30 sm:rounded-full sm:text-[13.5px]">
              {w.aclaracion}
            </p>
          )}
        </motion.div>

        <motion.div {...aparece(0.32)} className="mt-12">
          <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-[#8a6a2f] sm:text-[11px]">Termina en</p>
          <div className="mt-3 flex gap-2 sm:gap-3" role="timer" aria-live="off"
            aria-label={`Termina en ${falta.dias} días, ${falta.horas} horas y ${falta.minutos} minutos`}>
            <Cifra valor={falta.dias} nombre="Días" />
            <Cifra valor={falta.horas} nombre="Horas" />
            <Cifra valor={falta.minutos} nombre="Min" />
            <Cifra valor={falta.segundos} nombre="Seg" />
          </div>
          {promo.cierre && (
            <p className="mt-4 text-[13px] text-grafito sm:text-[14px]">Solo hasta el <b className="font-semibold text-tinta">{promo.cierre.replace(/^hasta el /, '')}</b></p>
          )}
        </motion.div>

        <motion.div {...aparece(0.4)} className="mt-10 flex w-full max-w-[520px] flex-col gap-3 px-4 sm:flex-row sm:px-0">
          {/* Con la colección en stock, el botón baja a ella; sin ella, al catálogo (justo debajo de la sección). */}
          <button type="button"
            onClick={promo.ofertas?.length
              ? () => document.getElementById(idStock)?.scrollIntoView({ behavior: 'smooth' })
              : onVerCatalogo}
            className={`${BOTON} flex-1 bg-tinta text-papel shadow-[0_14px_34px_-16px_rgba(26,26,26,.7)] hover:bg-black`}>
            {promo.ofertas?.length ? 'Ver la colección' : 'Ver el catálogo'}
            <ArrowDown className="h-4 w-4 text-[#e9cf88]" strokeWidth={2} aria-hidden="true" />
          </button>
          <a {...propsWhatsapp(w.whatsapp)}
            className={`${BOTON} flex-1 bg-white text-tinta ring-1 ring-tinta hover:bg-tinta hover:text-papel`}>
            <IconoWhatsapp size={16} />
            Apartar el mío
          </a>
        </motion.div>

        {w.conPaginaOfertas && (
          <motion.div {...aparece(0.45)} className="mt-5">
            <a
              href="/ofertas"
              className="inline-flex min-h-[44px] items-center gap-1.5 px-6 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8a6a2f] sm:px-3 sm:tracking-[0.2em] underline decoration-[#b8913f]/60 underline-offset-4 transition hover:text-tinta hover:decoration-tinta sm:text-[12px]"
            >
              Ver el catálogo de ofertas completo
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </a>
          </motion.div>
        )}

        {promo.ofertas?.length > 0 && (
          <Coleccion
            idStock={idStock}
            piezas={promo.ofertas}
            porcentaje={w.porcentajeColeccion}
            esBlackFriday={promo.tipo === 'black-friday'}
            textoPieza={w.textoPieza}
            emoji={w.emoji}
          />
        )}
      </div>
    </section>
  );
}

export default function PromoPortada(props) {
  return PROMO && promoEnFechas(PROMO) ? <SeccionPromo promo={PROMO} {...props} /> : null;
}
