import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Seo from '../components/Seo';
import TrustBar from '../components/TrustBar';
import { CloseIcon, FilterIcon } from '../components/Icons';
import { useProducts } from '../context/ProductsContext';
import { price } from '../lib/format';
import { agruparProdutos, emEstoque } from '../lib/agrupar';
import NotFound from './NotFound';

const RANGES = [
  { id: 'all', label: 'Todos os preços', min: 0, max: Infinity },
  { id: 'a', label: 'Até R$ 50', min: 0, max: 50 },
  { id: 'b', label: 'R$ 50 a R$ 100', min: 50, max: 100 },
  { id: 'c', label: 'R$ 100 a R$ 150', min: 100, max: 150 },
  { id: 'd', label: 'Acima de R$ 150', min: 150, max: Infinity },
];

function Filters({ categorias, slug, range, setRange, onNavigate }) {
  const cat = (to, label, active) => (
    <li key={to}>
      <Link to={to} onClick={onNavigate} className={`flex min-h-[44px] items-center px-3 ${active ? 'bg-ink font-semibold text-cream' : 'hover:bg-sand'}`}>{label}</Link>
    </li>
  );
  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-sans text-lg font-semibold">Categoria</h2>
        <ul className="mt-2">
          {cat('/produtos', 'Todas', !slug)}
          {categorias.map((c) => cat(`/categoria/${c.slug}`, c.nome, slug === c.slug))}
        </ul>
      </div>
      <fieldset>
        <legend className="font-sans text-lg font-semibold">Preço</legend>
        <div className="mt-2">
          {RANGES.map((r) => (
            <label key={r.id} className="flex min-h-[44px] cursor-pointer items-center gap-3 px-3 hover:bg-sand">
              <input type="radio" name="faixa" className="h-5 w-5 accent-[#A85A42]" checked={range === r.id} onChange={() => setRange(r.id)} />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export default function Catalog() {
  const { slug } = useParams();
  const { products, status, categorias } = useProducts();
  const [range, setRange] = useState('all');
  const [sheet, setSheet] = useState(false);

  const catAtual = slug ? categorias.find((c) => c.slug === slug) : null;
  const r = RANGES.find((x) => x.id === range);

  const agrupados = useMemo(() => agruparProdutos(products), [products]);
  const list = useMemo(
    () => agrupados.filter((p) => (!catAtual || p.categoriaSlug === catAtual.slug) && price(p) >= r.min && price(p) < r.max),
    [agrupados, catAtual, r],
  );
  const emEstoqueCount = list.filter(emEstoque).length;
  const mostrarFiltros = agrupados.length > 4;

  useEffect(() => {
    document.body.style.overflow = sheet ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sheet]);

  if (slug && status === 'ready' && !catAtual) {
    return <NotFound message="Categoria não encontrada." />;
  }

  const filters = <Filters categorias={categorias} slug={slug} range={range} setRange={setRange} onNavigate={() => setSheet(false)} />;

  const titulo = catAtual?.nome || 'Peças à venda';
  const descricao = catAtual
    ? `${catAtual.nome} à venda na Lisa La Belle, com estoque por variação.`
    : 'Peças à venda na Lisa La Belle. O catálogo mostra só o que está publicado.';

  return (
    <>
      <Seo title={titulo} description={descricao} />
      <div className="container-x py-6 md:py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl">{catAtual?.nome || 'Peças à venda'}</h1>
          <p className="mt-1 text-ink/75">{status === 'ready' ? `${emEstoqueCount} ${emEstoqueCount === 1 ? 'peça' : 'peças'} em estoque${list.length > emEstoqueCount ? ` · ${list.length - emEstoqueCount} esgotada${list.length - emEstoqueCount === 1 ? '' : 's'} no fim da lista` : ''}` : 'Carregando…'}</p>
        </div>
        {mostrarFiltros && <button onClick={() => setSheet(true)} className="btn-ghost lg:hidden"><FilterIcon width={20} height={20} /> Filtrar</button>}
      </div>

      <div className="grid-12 mt-6 gap-y-6 md:mt-8">
        {mostrarFiltros && <aside className="hidden lg:col-span-3 lg:block"><div className="sticky top-28">{filters}</div></aside>}

        <div className={mostrarFiltros ? 'col-span-12 lg:col-span-9' : 'col-span-12'}>
          {status === 'offline' && <p className="py-12 text-center">O catálogo ainda não está conectado ao banco da loja.</p>}
          {status === 'error' && <p className="py-12 text-center">Não foi possível carregar o catálogo. Tente novamente em instantes.</p>}
          {status === 'ready' && list.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-lg">Nenhuma peça nessa faixa de preço.</p>
              <button className="btn-ghost mt-4" onClick={() => setRange('all')}>Limpar filtro</button>
            </div>
          )}
          {status === 'ready' && list.length > 0 && emEstoqueCount === 0 && (
            <div className="mb-8 border border-sand bg-white p-5 text-center">
              <p className="font-semibold">Nada em estoque nesta categoria agora.</p>
              <p className="mt-1 text-ink/75">As peças abaixo estão esgotadas. Veja o que dá pra comprar hoje:</p>
              <Link to="/produtos" className="btn-cta mt-4">Ver peças em estoque</Link>
            </div>
          )}
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
            {status === 'loading' && Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
            {status === 'ready' && list.map((p, i) => <ProductCard key={p.sku} product={p} index={i} />)}
          </div>
        </div>
      </div>

      {/* Mobile: bottom sheet */}
      <div className={`fixed inset-0 z-50 lg:hidden ${sheet ? '' : 'pointer-events-none'}`} aria-hidden={!sheet}>
        <div onClick={() => setSheet(false)} className={`absolute inset-0 bg-ink/40 transition-opacity duration-300 ${sheet ? 'opacity-100' : 'opacity-0'}`} />
        <div role="dialog" aria-modal="true" aria-label="Filtros" className={`absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto bg-cream p-4 transition-transform duration-300 ease-out ${sheet ? 'translate-y-0' : 'translate-y-full'}`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl">Filtros</h2>
            <button onClick={() => setSheet(false)} className="-mr-2 flex h-12 w-12 items-center justify-center" aria-label="Fechar filtros"><CloseIcon /></button>
          </div>
          {filters}
          <button className="btn-cta mt-6 w-full" onClick={() => setSheet(false)}>Ver {list.length} {list.length === 1 ? 'peça' : 'peças'}</button>
        </div>
      </div>
      </div>
      <TrustBar className="mt-8" />
    </>
  );
}
