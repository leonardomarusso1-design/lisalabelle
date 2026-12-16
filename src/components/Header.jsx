import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { BagIcon, InstagramIcon } from './Icons';
import { INSTAGRAM_URL } from '../config';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';

const linkCls = ({ isActive }) =>
  `inline-flex min-h-11 items-center whitespace-nowrap font-semibold ${isActive ? 'text-cta underline decoration-2 underline-offset-8' : 'hover:text-cta'}`;

export default function Header() {
  const { count, bump, setOpen } = useCart();
  const { categorias } = useProducts();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (!menu) return undefined;
    const onKey = (event) => event.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  const links = useMemo(() => ([
    { to: '/produtos', label: 'Todas', end: true },
    ...categorias.map((cat) => ({ to: `/categoria/${cat.slug}`, label: cat.nome })),
  ]), [categorias]);

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-cream/95 backdrop-blur">
      <div className="container-x flex h-14 items-center justify-between gap-3 md:h-16">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center md:hidden"
            aria-expanded={menu}
            aria-label={menu ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMenu((aberto) => !aberto)}
          >
            <span className="flex w-5 flex-col gap-1.5" aria-hidden="true">
              <span className="h-0.5 bg-ink" />
              <span className="h-0.5 bg-ink" />
              <span className="h-0.5 bg-ink" />
            </span>
          </button>
          <Link to="/" className="flex items-center gap-2 font-serif text-xl font-bold tracking-tight md:text-2xl" aria-label="Lisa La Belle, início">
            <img src="/logo-lb.png" alt="" width="512" height="512" className="h-9 w-9 object-contain md:h-11 md:w-11" />
            Lisa La Belle
          </Link>
        </div>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Categorias">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={linkCls}>{link.label}</NavLink>
          ))}
        </nav>

        <div className="flex items-center">
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noreferrer"
          className="hidden h-12 items-center gap-2 px-2 font-semibold hover:text-cta sm:inline-flex"
          aria-label="Instagram da Lisa La Belle, @lisalabelleofc"
        >
          <InstagramIcon width={22} height={22} />
          <span className="hidden lg:inline">@lisalabelleofc</span>
        </a>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative flex h-12 w-12 items-center justify-center"
          aria-label={`Abrir sacola, ${count} ${count === 1 ? 'item' : 'itens'}`}
        >
          <span key={bump} className={bump ? 'animate-bag' : ''}><BagIcon width={28} height={28} /></span>
          {count > 0 && (
            <span className="absolute right-0 top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-cta px-1 text-cream">
              <span key={count} className="animate-num leading-none">{count}</span>
            </span>
          )}
        </button>
        </div>
      </div>

      {menu && (
        <nav className="border-t border-sand bg-cream px-4 py-2 md:hidden" aria-label="Categorias">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={() => setMenu(false)}
              className="flex min-h-11 items-center font-semibold"
            >
              {link.label}
            </NavLink>
          ))}
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 font-semibold text-cta">
            <InstagramIcon width={20} height={20} /> @lisalabelleofc
          </a>
        </nav>
      )}
    </header>
  );
}
