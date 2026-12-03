import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
// De promo.js y no de PromoPortada.jsx: esa trae la letra Playfair cursiva y framer-motion, y la cinta está en todas las páginas.
import { PROMO, promoEnFechas } from '../../asistente/src/lib/promo.js';

/**
 * La cinta de la promoción encima del menú, en todas las páginas: negra con letras doradas, corre sola (quieta si el
 * teléfono pide menos movimiento) y lleva a la sección de ofertas en la portada (`/?ofertas`, Home.jsx).
 * Va en el flujo de la página, no fija: al bajar se va con el contenido. El menú es fijo, así que mientras la cinta se ve
 * se pone debajo de ella con --alto-cinta (Navbar.jsx); al bajar, la variable llega a 0 y el menú vuelve arriba. Así no se
 * tapa nada en ninguna página. Desaparece sola al terminar la promo.
 */
export const ALTO_CINTA = 36;
const ORO = 'linear-gradient(100deg, #c9a24b, #f3dfa2 45%, #d6b46a)';

function frasesDe(p) {
  if (p.web?.cinta?.length) return p.web.cinta;
  if (p.tipo === 'black-friday') {
    return [
      'Black Friday Dekog',
      `${p.stock} % OFF en todo el stock`,
      `${p.personalizado} % OFF en pedidos personalizados`,
      `¡Extendido ${p.hastaCorto}!`,
      `${p.ofertas.length} camas en stock`,
    ];
  }
  return [p.nombre || p.titulo, `${p.hasta} % OFF en todo el mobiliario en stock`, p.dias || 'Hasta agotar existencia'];
}

function Tira({ frases }) {
  return (
    <span className="flex shrink-0 items-center">
      {frases.map((f) => (
        <span key={f} className="flex shrink-0 items-center">
          <span className="whitespace-nowrap px-5">{f}</span>
          <span className="text-[9px] text-[#d6b46a]" aria-hidden="true">◆</span>
        </span>
      ))}
    </span>
  );
}

function Cinta({ p }) {
  const [vigente, setVigente] = useState(() => promoEnFechas(p));
  const ancla = p.web?.ancla ?? (p.tipo === 'black-friday' ? 'black-friday' : 'ofertas');
  const frases = frasesDe(p);
  const textoQuieto = p.tipo === 'black-friday'
    ? `Black Friday · ${p.stock} % off · ¡Extendido ${p.hastaCorto}!`
    : `${p.nombre ?? 'Ofertas'} · ${p.hasta} % off en stock · ${p.hastaCorto ?? 'Solo mobiliario en stock'}`;

  // Se apaga sola al terminar (la página puede quedar abierta).
  useEffect(() => {
    const reloj = setInterval(() => setVigente(promoEnFechas(p)), 30000);
    return () => clearInterval(reloj);
  }, [p]);

  // El menú fijo, debajo de la cinta mientras se ve.
  useEffect(() => {
    const raiz = document.documentElement;
    if (!vigente) {
      raiz.style.setProperty('--alto-cinta', '0px');
      return undefined;
    }
    const ajustar = () => raiz.style.setProperty('--alto-cinta', `${Math.max(0, ALTO_CINTA - window.scrollY)}px`);
    ajustar();
    window.addEventListener('scroll', ajustar, { passive: true });
    window.addEventListener('resize', ajustar);
    return () => {
      window.removeEventListener('scroll', ajustar);
      window.removeEventListener('resize', ajustar);
      raiz.style.setProperty('--alto-cinta', '0px');
    };
  }, [vigente]);

  if (!vigente) return null;
  return (
    <Link to={`/?${ancla}`} id={`cinta-${ancla}`}
      aria-label={`${p.nombre ?? p.titulo}: ${p.titulo}. Ver las ofertas`}
      className="group relative z-[51] block overflow-hidden bg-[#080706] text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#f3dfa2] sm:text-[11px]"
      style={{ height: ALTO_CINTA }}>
      <span className="absolute inset-x-0 top-0 h-px opacity-70" style={{ backgroundImage: ORO }} aria-hidden="true" />
      <span className="absolute inset-x-0 bottom-0 h-px opacity-70" style={{ backgroundImage: ORO }} aria-hidden="true" />
      {/* Corre: dos copias seguidas y la animación «marquee» de index.css (mueve la mitad). Quieta con menos movimiento. */}
      <span className="flex h-full w-max items-center animate-marquee group-hover:[animation-play-state:paused] motion-reduce:hidden"
        style={{ animationDuration: '38s' }} aria-hidden="true">
        <Tira frases={frases} />
        <Tira frases={frases} />
      </span>
      <span className="hidden h-full items-center justify-center whitespace-nowrap px-4 motion-reduce:flex" aria-hidden="true">
        {textoQuieto}
      </span>
    </Link>
  );
}

export default function BarraBlackFriday() {
  return PROMO && promoEnFechas(PROMO) ? <Cinta p={PROMO} /> : null;
}
