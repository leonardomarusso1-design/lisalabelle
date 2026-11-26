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
import Kits from './pages/Kits';
import KitMontar from './pages/KitMontar';
import Conta from './pages/Conta';
import Suporte from './pages/Suporte';
import Admin from './pages/Admin';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/produtos" element={<Catalog />} />
          <Route path="/categoria/:slug" element={<Catalog />} />
          <Route path="/produto/:sku" element={<Product />} />
          <Route path="/kits" element={<Kits />} />
          <Route path="/kits/montar" element={<KitMontar />} />
          <Route path="/conta" element={<Conta />} />
          <Route path="/suporte" element={<Suporte />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
      <WhatsAppButton />
    </>
  );
}
