import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import WhatsAppButton from './components/WhatsAppButton';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Product from './pages/Product';
import NotFound from './pages/NotFound';
import Checkout from './pages/Checkout';
import Pedido, { PedidoRetorno } from './pages/Pedido';
import { Contato, Frete, Privacidade, Trocas } from './pages/Institucionais';
import Suporte from './pages/Suporte';
import Conta from './pages/Conta';
import Painel from './pages/Painel';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const painel = pathname.startsWith('/painel');

  return (
    <>
      <ScrollToTop />
      {!painel && <Header />}
      <main>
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
          <Route path="/contato" element={<Contato />} />
          <Route path="/suporte" element={<Suporte />} />
          <Route path="/conta" element={<Conta />} />
          <Route path="/painel" element={<Painel />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!painel && <Footer />}
      {!painel && <CartDrawer />}
      {!painel && <WhatsAppButton />}
    </>
  );
}
