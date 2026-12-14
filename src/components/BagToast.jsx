import { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext';

export default function BagToast() {
  const { bump } = useCart();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!bump) return undefined;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 1600);
    return () => clearTimeout(timer);
  }, [bump]);

  if (!visible) return null;
  return (
    <p role="status" className="toast-in fixed bottom-24 left-1/2 z-50 -translate-x-1/2 bg-ink px-4 py-3 text-cream shadow-lg">
      Adicionado à sacola
    </p>
  );
}
