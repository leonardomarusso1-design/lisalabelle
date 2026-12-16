import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CloseIcon, MinusIcon, PlusIcon, BagIcon } from './Icons';
import { useCart } from '../context/CartContext';
import { moneyFromCents } from '../lib/format';

export default function CartDrawer() {
  const { open, setOpen, items, setQty, remove, count } = useCart();

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, setOpen]);

  const total = items.reduce((sum, it) => sum + it.qty * (it.precoCentavos || Math.round(it.preco * 100)), 0);

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-ink/50 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Sacola"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-cream transition-transform duration-300 ${open ? 'translate-x-0 shadow-2xl' : 'translate-x-full shadow-none'}`}
      >
        <div className="flex items-center justify-between border-b border-sand px-4 py-4 md:px-6">
          <h2 className="font-serif text-xl">Sua sacola ({count})</h2>
          <button onClick={() => setOpen(false)} className="flex h-11 w-11 items-center justify-center" aria-label="Fechar sacola">
            <CloseIcon />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <BagIcon width={48} height={48} className="text-cta" />
            <p className="font-serif text-lg">Sua sacola está vazia.</p>
            <Link to="/produtos" onClick={() => setOpen(false)} className="btn-cta">Ver o que está à venda</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-sand overflow-y-auto px-4 md:px-6">
              {items.map((it) => (
                <li key={it.key} className="flex gap-3 py-4">
                  <Link to={it.sku ? `/produto/${it.sku}` : '/produtos'} onClick={() => setOpen(false)} className="block aspect-[3/4] h-24 w-auto shrink-0 bg-sand">
                    {it.imagem ? <img src={it.imagem} alt="" className="h-full w-full object-contain object-center" /> : null}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="line-clamp-2 text-sm font-semibold">
                      {it.nome}
                      {it.kit && <span className="ml-2 bg-cta px-1.5 py-0.5 text-xs font-bold text-cream">KIT</span>}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">{it.detalhe}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center border border-sand bg-white">
                        <button className="flex h-10 w-10 items-center justify-center" aria-label="Diminuir quantidade" onClick={() => (it.qty > 1 ? setQty(it.key, it.qty - 1) : remove(it.key))}>
                          <MinusIcon width={14} height={14} />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">{it.qty}</span>
                        <button className="flex h-10 w-10 items-center justify-center disabled:opacity-40" aria-label={it.kit ? 'Kit é um item só' : 'Aumentar quantidade'} disabled={it.kit || (it.max != null && it.qty >= it.max)} onClick={() => setQty(it.key, it.qty + 1)}>
                          <PlusIcon width={14} height={14} />
                        </button>
                      </div>
                      <p className="text-sm font-bold">{moneyFromCents((it.precoCentavos || Math.round(it.preco * 100)) * it.qty)}</p>
                    </div>
                    <button onClick={() => remove(it.key)} className="mt-1 self-start text-sm text-muted underline">Remover</button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-sand px-4 py-4 md:px-6">
              <div className="flex items-baseline justify-between font-bold">
                <span>Produtos</span>
                <span className="text-xl text-cta">{moneyFromCents(total)}</span>
              </div>
              <p className="mt-1 text-xs text-muted">O frete é calculado pelo CEP na finalização da compra.</p>
              <Link to="/checkout" onClick={() => setOpen(false)} className="btn-cta mt-4 w-full">Finalizar compra</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
