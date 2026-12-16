import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Seo from '../components/Seo';
import TrustBar from '../components/TrustBar';
import { CloseIcon, FilterIcon } from '../components/Icons';
import { useProducts } from '../context/ProductsContext';
import { agruparProdutos, emEstoque, estoqueTotal } from '../lib/agrupar';
import { COLECOES, colecaoPorSlug, textoContagem } from '../lib/colecoes';
import NotFound from './NotFound';

const RANGES = [
  { id: 'all', label: 'Todos os preços', min: 0, max: Infinity },
  { id: 'a', label: 'Até R$ 50', min: 0, max: 50 },
  { id: 'b', label: 'R$ 50 a R$ 100', min: 50, max: 100 },
  { id: 'c', label: 'R$ 100 a R$ 150', min: 100, max: 150 },
  { id: 'd', label: 'Acima de R$ 150', min: 150, max: Infinity },
];

function Filters({ slug, range, setRange, onNavigate }) {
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
          {COLECOES.map((colecao) => cat(`/categoria/${colecao.slug}`, colecao.nome, slug === colecao.slug))}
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

  // Coleções virtuais (feminino = camisolas+feminino, masculino = shorts)
  // têm prioridade; categoria real fora da lista fixa também funciona.
  const colecao = slug ? colecaoPorSlug(slug) : null;
  const catApi = slug ? categorias.find((c) => c.slug === slug) : null;
  const slugsAceitos = colecao ? colecao.categorias : catApi ? [catApi.slug] : null;
  const titulo = colecao?.nome || catApi?.nome || 'Peças à venda';
  const descricao = colecao?.descricao
    || (catApi
      ? `${catApi.nome} à venda na Lisa La Belle, com estoque por variação.`
      : 'Peças à venda na Lisa La Belle. O catálogo mostra só o que está publicado.');

  const r = RANGES.find((x) => x.id === range);
  const agrupados = useMemo(() => agruparProdutos(products), [products]);
  const list = useMemo(
    () => agrupados.filter((p) => {
      if (slugsAceitos && !slugsAceitos.includes(p.categoriaSlug)) return false;
      const preco = (p.precoCentavos || 0) / 100;
      return preco >= r.min && preco < r.max;
    }),
    // slugsAceitos é derivado de colecao/catApi (estável por slug)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [agrupados, slug, catApi?.slug, r],
  );
  const modelosEmEstoque = list.filter(emEstoque).length;
  const unidadesEmEstoque = list.reduce((sum, p) => sum + estoqueTotal(p), 0);
  const esgotados = list.length - modelosEmEstoque;

  useEffect(() => {
    document.body.style.overflow = sheet ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sheet]);

  if (slug && status === 'ready' && !colecao && !catApi) {
    return <NotFound message="Categoria não encontrada." />;
  }

  const filters = <Filters slug={slug} range={range} setRange={setRange} onNavigate={() => setSheet(false)} />;

  const contagem = status !== 'ready'
    ? 'Carregando…'
    : modelosEmEstoque > 0
      ? `${textoContagem({ modelos: modelosEmEstoque, unidades: unidadesEmEstoque })}${esgotados > 0 ? ` · ${esgotados} ${esgotados === 1 ? 'modelo esgotado' : 'modelos esgotados'} no fim da lista` : ''}`
      : list.length > 0
        ? `Nenhum modelo em estoque agora · ${list.length} ${list.length === 1 ? 'modelo esgotado' : 'modelos esgotados'} abaixo`
        : 'Nenhuma peça nesta categoria agora.';

  return (
    <>
      <Seo title={titulo} description={descricao} />
      <div className="container-x py-6 md:py-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl">{titulo}</h1>
            <p className="mt-1 text-ink/75">{contagem}</p>
          </div>
          <button onClick={() => setSheet(true)} className="btn-ghost lg:hidden">
            <FilterIcon width={20} height={20} /> Filtrar
          </button>
        </div>

        <div className="grid-12 mt-6 gap-y-6 md:mt-8">
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-28">{filters}</div>
          </aside>

          <div className="col-span-12 lg:col-span-9">
            {status === 'offline' && <p className="py-12 text-center">O catálogo ainda não está conectado ao banco da loja.</p>}
            {status === 'error' && <p className="py-12 text-center">Não foi possível carregar o catálogo. Tente novamente em instantes.</p>}
            {status === 'ready' && list.length === 0 && (
              <div className="py-12 text-center">
                <p className="text-lg">
                  {range !== 'all'
                    ? 'Nenhuma peça nessa faixa de preço.'
                    : 'Nenhuma peça nesta categoria agora.'}
                </p>
                {range !== 'all' ? (
                  <button className="btn-ghost mt-4" onClick={() => setRange('all')}>Limpar filtro</button>
                ) : (
                  <Link to="/produtos" className="btn-cta mt-4">Ver todas as peças</Link>
                )}
              </div>
            )}
            {status === 'ready' && list.length > 0 && modelosEmEstoque === 0 && (
              <div className="mb-8 border border-sand bg-white p-5 text-center">
                <p className="font-semibold">Nada em estoque nesta categoria agora.</p>
                <p className="mt-1 text-ink/75">As peças abaixo estão esgotadas. Veja o que dá pra comprar hoje:</p>
                <Link to="/produtos" className="btn-cta mt-4">Ver peças em estoque</Link>
              </div>
            )}
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">
              {status === 'loading' && Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} />)}
              {status === 'ready' && list.map((p, i) => <ProductCard key={p.slug} product={p} index={i} />)}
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
            <button className="btn-cta mt-6 w-full" onClick={() => setSheet(false)}>
              Ver {list.length} {list.length === 1 ? 'modelo' : 'modelos'}
            </button>
          </div>
        </div>
      </div>
      <TrustBar className="mt-8" />
    </>
  );
}
