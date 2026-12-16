import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import AnnouncementBar from './components/AnnouncementBar';
import Header from './components/Header';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import ErrorBoundary from './components/ErrorBoundary';
import BagToast from './components/BagToast';
import WhatsAppButton from './components/WhatsAppButton';
import MobileCartBar from './components/MobileCartBar';
import { useCart } from './context/CartContext';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Product from './pages/Product';
import NotFound from './pages/NotFound';
import Checkout from './pages/Checkout';
import Pedido, { PedidoRetorno } from './pages/Pedido';
import { Contato, Frete, Privacidade, Termos, Trocas } from './pages/Institucionais';
import Suporte from './pages/Suporte';
import Conta from './pages/Conta';
import Painel from './pages/Painel';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      // Âncora (ex.: /produto/SM01#kit): espera a página montar e rola até lá.
      const timer = setTimeout(() => {
        const alvo = document.querySelector(hash);
        if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.scrollTo(0, 0);
      }, 80);
      return () => clearTimeout(timer);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const painel = pathname.startsWith('/painel');
  const { count } = useCart();
  const reservaSacola = !painel && count > 0 && !pathname.startsWith('/produto/') && !pathname.startsWith('/checkout');

  return (
    <>
      <ScrollToTop />
      {!painel && (
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-cream focus:px-4 focus:py-3">
          Ir para o conteúdo
        </a>
      )}
      {!painel && <AnnouncementBar />}
      {!painel && <Header />}
      <main id="conteudo" className={reservaSacola ? 'pb-16 md:pb-0' : ''}>
        <ErrorBoundary resetKey={pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/produtos" element={<Catalog />} />
          <Route path="/categoria/:slug" element={<Catalog />} />
          <Route path="/produto/:sku" element={<Product />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pedido/retorno" element={<PedidoRetorno />} />
          <Route path="/pedido/:code" element={<Pedido />} />
          <Route path="/trocas" element={<Trocas />} />
          <Route path="/frete" element={<Frete />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route path="/termos" element={<Termos />} />
          <Route path="/contato" element={<Contato />} />
          <Route path="/suporte" element={<Suporte />} />
          <Route path="/conta" element={<Conta />} />
          <Route path="/painel" element={<Painel />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </ErrorBoundary>
      </main>
      {!painel && <Footer />}
      {!painel && <BagToast />}
      {!painel && <CartDrawer />}
      {!painel && <MobileCartBar />}
      {!painel && <WhatsAppButton />}
    </>
  );
}
