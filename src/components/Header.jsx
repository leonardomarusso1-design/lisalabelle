import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { BagIcon, CloseIcon, SearchIcon, UserIcon } from './Icons';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import ProductImage from './ProductImage';
import { money } from '../lib/format';

const LINKS = [
  { to: '/produtos', label: 'Todas as peças', end: true },
  { to: '/categoria/feminino', label: 'Feminino' },
  { to: '/categoria/masculino', label: 'Masculino' },
  { to: '/kits', label: 'Kits' },
  { to: '/suporte', label: 'Ajuda & Suporte' },
];

const linkCls = ({ isActive }) =>
  `relative whitespace-nowrap font-semibold transition-colors after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-0 after:bg-cta after:transition-all after:duration-300 hover:after:w-full ${
    isActive ? 'text-cta after:w-full' : 'hover:text-cta'
  }`;

function SearchPanel({ onClose }) {
  const { products } = useProducts();
  const [q, setQ] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  const results = useMemo(() => {
    const termo = q.trim().toLowerCase();
    if (!termo) return products.slice(0, 5);
    return products.filter((p) => [p.nome, p.sku, p.categoria, p.tecido, ...p.cores]
      .join(' ').toLowerCase().includes(termo)).slice(0, 8);
  }, [q, products]);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Buscar produtos">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} />
      <div className="relative mx-auto mt-16 w-[calc(100%-2rem)] max-w-2xl bg-cream shadow-2xl">
        <div className="flex items-center gap-3 border-b border-sand px-4 py-3">
          <SearchIcon width={22} height={22} className="text-cta" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por peça, cor ou código (ex.: SM01)"
            aria-label="Buscar por peça, cor ou código"
            className="min-h-[48px] flex-1 bg-transparent text-lg outline-none placeholder:text-ink/50"
          />
          <button onClick={onClose} className="flex h-11 w-11 items-center justify-center hover:text-cta" aria-label="Fechar busca">
            <CloseIcon />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-3">
          <p className="px-1 pb-2 text-ink/70">{q.trim() ? `${results.length} resultado(s)` : 'Peças em destaque'}</p>
          {results.length === 0 && <p className="p-6 text-center text-ink/70">Nenhuma peça encontrada para “{q}”.</p>}
          <ul className="grid gap-1">
            {results.map((p) => (
              <li key={p.sku}>
                <Link to={`/produto/${p.sku}`} onClick={onClose} className="flex items-center gap-3 p-2 transition-colors hover:bg-sand">
                  <span className="h-16 w-14 shrink-0 overflow-hidden bg-sand">
                    <ProductImage product={p} color={p.cores[0]} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug line-clamp-2">{p.nome}</span>
                    <span className="block text-ink/70">{p.sku} · {p.categoria}</span>
                  </span>
                  <span className="font-semibold">{money(p.preco_promocional ?? p.preco)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function Header() {
  const { count, bump, setOpen } = useCart();
  const [search, setSearch] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-cream/95 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-2 md:h-20">
        <Link to="/" className="flex shrink-0 items-center gap-3 font-serif text-xl font-bold tracking-tight md:text-2xl" aria-label="Lisa La Belle — início">
          <img src="/logo-lb.png" alt="" width="44" height="44" className="h-10 w-10 md:h-12 md:w-12" />
          Lisa La Belle
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Principal">
          {LINKS.map((l) => (<NavLink key={l.to} {...l} className={linkCls}>{l.label}</NavLink>))}
        </nav>

        <div className="flex items-center gap-1 md:gap-2">
          <button
            onClick={() => setSearch(true)}
            className="flex h-12 w-12 items-center justify-center transition-colors hover:text-cta"
            aria-label="Buscar produtos"
          >
            <SearchIcon width={26} height={26} />
          </button>
          <Link
            to="/conta"
            className="hidden h-12 w-12 items-center justify-center transition-colors hover:text-cta sm:flex"
            aria-label="Minha conta"
            title="Minha conta"
          >
            <UserIcon width={26} height={26} />
          </Link>
          <button
            onClick={() => setOpen(true)}
            className="relative -mr-2 flex h-12 w-12 items-center justify-center"
            aria-label={`Abrir sacola, ${count} ${count === 1 ? 'item' : 'itens'}`}
          >
            <span key={bump} className={bump ? 'animate-bag' : ''}><BagIcon width={28} height={28} /></span>
            {count > 0 && (
              <span className="absolute right-0 top-1 flex h-6 min-w-[24px] items-center justify-center overflow-hidden rounded-full bg-cta px-1 text-cream">
                <span key={count} className="animate-num leading-none">{count}</span>
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile: linha própria de pílulas rolável */}
      <nav className="container-x grid grid-cols-5 gap-1 pb-3 text-xs md:hidden" aria-label="Principal">
        {LINKS.map((l) => (
          <NavLink
            key={l.to}
            {...l}
            className={({ isActive }) =>
              `flex min-h-[40px] items-center justify-center border px-1 text-center font-semibold transition-colors ${isActive ? 'border-ink bg-ink text-cream' : 'border-sand'}`
            }
          >
            {l.label === 'Todas as peças' ? 'Todas' : l.label === 'Ajuda & Suporte' ? 'Ajuda' : l.label}
          </NavLink>
        ))}
      </nav>

      {search && <SearchPanel onClose={() => setSearch(false)} />}
    </header>
  );
}
