import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { pageTransition, animatePresenceConfig } from './utils/animations';
import { eventoMeta } from './utils/meta';

import { MarcaD } from './components/asistente/LogoDekog';

// ─── Layout ──────────────────────────────────────────────────────────────────
import Layout from './components/Layout';
import SelectorWhatsapp from './components/SelectorWhatsapp';
// Sin carga perezosa: el aviso de error tiene que estar aunque no cargue el archivo de una página.
import NoEncontrada, { ErrorDePagina } from './pages/NoEncontrada';

// ─── Páginas reales cargadas perezosamente (Code Splitting) ───────────────────
const Home            = lazy(() => import('./pages/Home'));
const Arquitectura    = lazy(() => import('./pages/Arquitectura'));
const Proyectos       = lazy(() => import('./pages/Proyectos'));
const Servicios       = lazy(() => import('./pages/Servicios'));
const Contacto        = lazy(() => import('./pages/Contacto'));
const NosotrosPage    = lazy(() => import('./pages/NosotrosPage'));
const HomeMueblesPage = lazy(() => import('./pages/HomeMueblesPage'));
const LinksPage       = lazy(() => import('./pages/LinksPage'));

// ─── Pantalla de carga: la D de rayas latiendo (la que pidió la dueña, 24-oct) ─────────────────
const PageLoader = () => (
  <div className="fixed inset-0 bg-[#FDFCFA] z-50 flex items-center justify-center text-[#1a1a1a]">
    <MarcaD className="h-10 w-10 animate-pulse" />
  </div>
);

// ─── Modales y drawers globales ───────────────────────────────────────────────
import Cart      from './components/Cart';
import QuickView from './components/QuickView';

// ─── Animación de transición ──────────────────────────────────────────────────
const PageWrapper = ({ children }) => (
  <motion.div {...pageTransition}>
    {children}
  </motion.div>
);

// ─── Contenido principal (dentro del Router para poder usar useLocation) ──────
function AppContent() {
  // Estado global del catálogo y carrito
  const [categoria, setCategoria]             = useState('Todos');
  const [carrito, setCarrito]                 = useState([]);
  const [abierto, setAbierto]                 = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [searchQuery, setSearchQuery]         = useState('');
  const [visibleCount, setVisibleCount]       = useState(12);
  const catalogRef = useRef(null);
  const location   = useLocation();
  const navigate   = useNavigate();

  // Scroll al tope en cada cambio de ruta
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Píxel de Meta: una visita por página (también la primera; ver utils/meta.js).
  useEffect(() => {
    eventoMeta('PageView');
  }, [location.pathname]);

  // Reveal animation observer
  useEffect(() => {
    const observe = () => {
      const observer = new IntersectionObserver(
        (entries) => entries.forEach(e => e.isIntersecting && e.target.classList.add('visible')),
        { threshold: 0.1 }
      );
      document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
      return observer;
    };
    const obs     = observe();
    const timeout = setTimeout(observe, 500);
    return () => { obs.disconnect(); clearTimeout(timeout); };
  }, [location.pathname]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const add = (p) => {
    // Píxel de Meta: agregó al carrito (desde la tarjeta o la vista rápida). El id es el del modelo, como en
    // ViewContent: la medida va en el nombre.
    eventoMeta('AddToCart', {
      content_ids: [String(p.id).split('-')[0]],
      content_name: p.nombre,
      content_category: p.categoria,
      value: p.precio,
    });
    setCarrito(prev => {
      const existe = prev.find(x => x.id === p.id);
      return existe
        ? prev.map(x => x.id === p.id ? { ...x, cant: x.cant + 1 } : x)
        : [...prev, { ...p, cant: 1 }];
    });
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCategoria('Todos');
    setVisibleCount(12);
    // El catálogo solo está en la portada: desde otra página, se va allí y se baja a los resultados en cuanto aparece
    // (24-oct; antes la búsqueda desde otra página no mostraba nada).
    if (location.pathname !== '/') navigate('/');
    let intentos = 0;
    const bajar = () => {
      if (catalogRef.current) setTimeout(() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' }), 150);
      else if (++intentos < 40) setTimeout(bajar, 100);
    };
    bajar();
  };

  const handleCategoryClick = (cat) => {
    setCategoria(cat);
    setSearchQuery('');
    setVisibleCount(12);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setCategoria('Todos');
  };

  // ── Props que necesita el Layout (pasan al Navbar) ────────────────────────
  const layoutProps = {
    cartCount:       carrito.length,
    onCartOpen:      () => setAbierto(true),
    onSearch:        handleSearch,
    onCategoryClick: handleCategoryClick,
  };

  // ── Props que necesita Home (catálogo completo) ───────────────────────────
  const homeProps = {
    categoria, setCategoria,
    carrito,   setCarrito,
    abierto,   setAbierto,
    quickViewProduct, setQuickViewProduct,
    searchQuery, setSearchQuery,
    visibleCount, setVisibleCount,
    catalogRef,
    add,
    handleSearch,
    handleCategoryClick,
    handleClearSearch,
  };

  return (
    <>
      {/*
        ┌─────────────────────────────────────────────────────────────────┐
        │  PATRÓN CORRECTO React Router v6 — rutas anidadas              │
        │                                                                 │
        │  <Route element={<Layout/>}>   ← sin path, actúa de armazón   │
        │    <Route index .../>          ← /                             │
        │    <Route path="/x" .../>      ← /nosotros, /home, etc.       │
        │  </Route>                                                       │
        │                                                                 │
        │  React Router inyecta cada página en el <Outlet/> de Layout.  │
        └─────────────────────────────────────────────────────────────────┘
      */}
      <Suspense fallback={<PageLoader />}>
        {/* Si una página falla al pintarse, un aviso con los WhatsApp en vez de la página en blanco. */}
        <ErrorDePagina ruta={location.key}>
        <Routes>
          <Route element={<Layout {...layoutProps} />}>

            {/* ── / ─────────────────────────────────────────────────── */}
            <Route index element={
              <AnimatePresence {...animatePresenceConfig}>
                <PageWrapper key="inicio">
                  <Home {...homeProps} />
                </PageWrapper>
              </AnimatePresence>
            } />

            {/* ── /nosotros ─────────────────────────────────────────── */}
            <Route path="/nosotros" element={
              <AnimatePresence {...animatePresenceConfig}>
                <PageWrapper key="nosotros">
                  <NosotrosPage />
                </PageWrapper>
              </AnimatePresence>
            } />

            {/* ── /home (sección muebles/hogar como página propia) ──── */}
            <Route path="/home" element={
              <AnimatePresence {...animatePresenceConfig}>
                <PageWrapper key="home">
                  <HomeMueblesPage
                    categoria={categoria}
                    setCategoria={setCategoria}
                    handleCategoryClick={handleCategoryClick}
                    add={add}
                    setQuickViewProduct={setQuickViewProduct}
                  />
                </PageWrapper>
              </AnimatePresence>
            } />

            {/* ── /arquitectura ─────────────────────────────────────── */}
            <Route path="/arquitectura" element={
              <AnimatePresence {...animatePresenceConfig}>
                <PageWrapper key="arquitectura">
                  <Arquitectura />
                </PageWrapper>
              </AnimatePresence>
            } />

            {/* ── /proyectos ────────────────────────────────────────── */}
            <Route path="/proyectos" element={
              <AnimatePresence {...animatePresenceConfig}>
                <PageWrapper key="proyectos">
                  <Proyectos />
                </PageWrapper>
              </AnimatePresence>
            } />

            {/* ── /servicios ────────────────────────────────────────── */}
            <Route path="/servicios" element={
              <AnimatePresence {...animatePresenceConfig}>
                <PageWrapper key="servicios">
                  <Servicios />
                </PageWrapper>
              </AnimatePresence>
            } />

            {/* ── /contacto ─────────────────────────────────────────── */}
            <Route path="/contacto" element={
              <AnimatePresence {...animatePresenceConfig}>
                <PageWrapper key="contacto">
                  <Contacto />
                </PageWrapper>
              </AnimatePresence>
            } />

            {/* ── Cualquier otra ruta (antes, en blanco): utils/rutas.js ── */}
            <Route path="*" element={
              <AnimatePresence {...animatePresenceConfig}>
                <PageWrapper key="no-encontrada">
                  <NoEncontrada />
                </PageWrapper>
              </AnimatePresence>
            } />

          </Route>

            {/* ── /links (Link in Bio — sin Layout/Navbar/Footer) ──── */}
            <Route path="/links" element={
              <AnimatePresence {...animatePresenceConfig}>
                <PageWrapper key="links">
                  <LinksPage />
                </PageWrapper>
              </AnimatePresence>
            } />

          </Routes>
        </ErrorDePagina>
      </Suspense>

      {/* ── Drawer del carrito (persiste entre rutas) ─────────────────── */}
      <Cart
        carrito={carrito}
        setCarrito={setCarrito}
        abierto={abierto}
        setAbierto={setAbierto}
      />

      {/* ── «¿Con quién quieres hablar?» (Línea 1 o 2): lo abren los botones de WhatsApp ── */}
      <SelectorWhatsapp />

      {/* ── Modal de Quick View ───────────────────────────────────────── */}
      <QuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAdd={add}
      />
    </>
  );
}

// ─── Raíz de la aplicación ────────────────────────────────────────────────────
export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}