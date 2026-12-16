import { useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { money } from '../lib/format';

export default function MobileCartBar() {
  const { count, subtotal, setOpen } = useCart();
  const { pathname } = useLocation();
  if (!count || pathname.startsWith('/produto/') || pathname.startsWith('/checkout') || pathname.startsWith('/painel')) {
    return null;
  }
  const rotulo = count === 1 ? '1 item' : `${count} itens`;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-cream/95 px-4 py-2 md:hidden">
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-11 w-full items-center justify-between gap-3">
        <span className="font-semibold">{rotulo}</span>
        <span className="font-serif text-xl">{money(subtotal)}</span>
      </button>
    </div>
  );
}
