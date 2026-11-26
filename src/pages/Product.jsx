import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Crossfade from '../components/Crossfade';
import ProductImage from '../components/ProductImage';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Seo from '../components/Seo';
import Faq from '../components/Faq';
import TrustBar from '../components/TrustBar';
import SizeGuideModal from '../components/SizeGuideModal';
import ShippingCalculator from '../components/ShippingCalculator';
import { ArrowIcon, CheckIcon, LockIcon, PixIcon, TruckIcon } from '../components/Icons';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { catSlug, getPhotos, getStock, isLow, money, price } from '../lib/format';
import { colorHex } from '../lib/colors';
import { SITE_URL, WHATSAPP_NUMBER } from '../config';
import NotFound from './NotFound';

const VIEWS = ['Frente', 'Costas', 'Detalhe'];

export default function Product() {
  const { sku } = useParams();
  const { bySku, products, status } = useProducts();
  const { add } = useCart();
  const p = bySku[sku];

  const [cor, setCor] = useState(null);
  const [tam, setTam] = useState(null);
  const [view, setView] = useState(0);
  const [err, setErr] = useState(false);
  const [added, setAdded] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  useEffect(() => {
    if (!p) return;
    const first = p.cores.find((c) => p.tamanhos.some((t) => getStock(p, c, t) > 0)) || p.cores[0];
    setCor(first); setTam(null); setView(0); setErr(false); setAdded(false);
  }, [p]);

  if (status === 'loading') return <div className="container-x py-12"><div className="grid-12"><div className="skeleton col-span-12 aspect-[4/5] animate-shimmer lg:col-span-7" /></div></div>;
  if (!p) return <NotFound message="Peça não encontrada." />;
  if (!cor) return null;

  const stock = tam ? getStock(p, cor, tam) : null;
  const low = stock != null && isLow(stock);
  const photos = getPhotos(p, cor);
  const nViews = photos ? photos.length : VIEWS.length;
  const promo = p.preco_promocional;
  const colorOut = (c) => p.tamanhos.every((t) => getStock(p, c, t) === 0);
  const preco = promo ?? p.preco;

  const pickColor = (c) => {
    setCor(c);
    if (tam && getStock(p, c, tam) === 0) setTam(null);
  };

  const addToBag = () => {
    if (!tam) { setErr(true); return; }
    add({
      key: `${p.sku}|${cor}|${tam}`, sku: p.sku, nome: p.nome, cor, tam,
      preco, qty: 1, max: Number.isFinite(stock) ? stock : null,
      imagem: photos?.[0],
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const related = products.filter((x) => x.categoria === p.categoria && x.sku !== p.sku).slice(0, 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nome,
    sku: p.sku,
    description: p.descricao,
    brand: { '@type': 'Brand', name: 'Lisa La Belle' },
    image: photos?.map((f) => (SITE_URL ? `${SITE_URL}${f}` : f)),
    offers: {
      '@type': 'Offer',
      price: preco.toFixed(2),
      priceCurrency: 'BRL',
      availability: p.tamanhos.some((t) => getStock(p, cor, t) > 0)
        ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      ...(SITE_URL ? { url: `${SITE_URL}/produto/${p.sku}` } : {}),
    },
  };

  const faqProduto = [
    {
      pergunta: 'Quais tamanhos estão disponíveis?',
      resposta: `Esta peça é oferecida nos tamanhos ${p.tamanhos.join(', ')}. A disponibilidade por cor aparece na seleção acima; tamanhos esgotados ficam riscados.`,
    },
    {
      pergunta: 'Qual é o tecido?',
      resposta: `${p.tecido}. ${p.descricao}`,
    },
    {
      pergunta: 'Como cuidar da peça?',
      resposta: p.cuidados || 'Lavar com água fria e secar à sombra.',
    },
  ];

  return (
    <>
      <Seo title={p.seo_title || p.nome} description={p.seo_description || p.descricao} image={photos?.[0]} type="product" jsonLd={jsonLd} />
      <div className="container-x pb-28 pt-4 md:pb-10 md:pt-6">
        <nav aria-label="Trilha" className="mb-4 flex flex-wrap items-center gap-1 text-ink/70">
          <Link to="/" className="hover:text-cta">Início</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/categoria/${catSlug(p.categoria)}`} className="hover:text-cta">{p.categoria}</Link>
          <span aria-hidden="true">/</span>
          <span className="truncate text-ink">{p.nome}</span>
        </nav>

        <div className="grid-12 gap-y-8">
          {/* GALERIA */}
          <div className="col-span-12 lg:col-span-7">
            <div className="flex flex-col gap-3 lg:flex-row-reverse lg:items-start">
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px] overflow-hidden rounded-sm bg-sand shadow-sm">
                <Crossfade id={`${cor}|${view}`}>
                  <ProductImage product={p} color={cor} view={view} priority />
                </Crossfade>
                {!photos && <span className="absolute left-3 top-3 bg-cream/90 px-2 py-1 text-xs">Foto ilustrativa</span>}
                <span className="absolute bottom-3 right-3 rounded bg-cream/90 px-3 py-1.5 text-sm font-semibold shadow-sm">{cor}</span>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-1 lg:w-24 lg:flex-col lg:overflow-visible lg:pb-0">
                {Array.from({ length: nViews }, (_, i) => (
                  <button
                    key={i}
                    onClick={() => setView(i)}
                    aria-label={`Ver foto ${i + 1}${photos ? '' : ` — ${VIEWS[i]}`}`}
                    aria-current={view === i}
                    className={`aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-sm bg-sand transition-all duration-300 lg:w-full ${view === i ? 'ring-2 ring-cta ring-offset-2 ring-offset-cream' : 'opacity-70 hover:-translate-y-0.5 hover:opacity-100'}`}
                  >
                    <ProductImage product={p} color={cor} view={i} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* INFO */}
          <div className="col-span-12 lg:col-span-5">
            <p className="font-semibold uppercase tracking-widest text-cta">{p.categoria}</p>
            <h1 className="mt-1 text-2xl font-serif font-bold md:text-3xl">{p.nome}</h1>
            <p className="mt-1 text-ink/70">Código {p.sku} · {p.tecido}</p>

            <p className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="font-serif text-3xl font-bold text-ink">{money(preco)}</span>
              {promo != null && <span className="text-lg text-ink/60 line-through">{money(p.preco)}</span>}
              <span className="text-xs text-ink/75 font-normal">ou em até 6x no cartão</span>
            </p>
            {low && <p className="mt-2 inline-block rounded bg-cta/15 px-3 py-1 text-xs font-semibold text-cta">🔥 Últimas unidades{Number.isFinite(stock) ? ` (${stock} disponíveis)` : ''}</p>}

            <div className="mt-6 border-t border-sand pt-4">
              <p className="font-semibold">Cor selecionada: <span className="font-normal text-cta">{cor}</span></p>
              <div className="mt-2.5 flex flex-wrap gap-3" role="radiogroup" aria-label="Cor">
                {p.cores.map((c) => (
                  <button
                    key={c}
                    role="radio"
                    aria-checked={cor === c}
                    aria-label={colorOut(c) ? `${c} (esgotada)` : c}
                    title={c}
                    onClick={() => pickColor(c)}
                    className={`relative h-11 w-11 rounded-full border border-ink/20 transition-all duration-200 hover:scale-110 ${cor === c ? 'ring-2 ring-cta ring-offset-2 ring-offset-cream' : 'hover:ring-2 hover:ring-sand hover:ring-offset-2 hover:ring-offset-cream'} ${colorOut(c) ? 'opacity-40' : ''}`}
                    style={{ backgroundColor: colorHex(c) }}
                  >
                    {cor === c && <CheckIcon className={`absolute inset-0 m-auto ${['Branco', 'Branca', 'Cru', 'Bege', 'Nude', 'Azul Bebe', 'Rosa', 'Verde Florescente'].includes(c) ? 'text-ink' : 'text-cream'}`} width={20} height={20} />}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <p className="font-semibold">Tamanho: {tam && <span className="font-bold text-cta">{tam}</span>}</p>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cta underline hover:text-ink"
                >
                  📏 Tabela de Medidas
                </button>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Tamanho">
                {p.tamanhos.map((t) => {
                  const out = getStock(p, cor, t) === 0;
                  return (
                    <button
                      key={t}
                      role="radio"
                      aria-checked={tam === t}
                      disabled={out}
                      aria-label={out ? `${t} (esgotado)` : t}
                      onClick={() => { setTam(t); setErr(false); }}
                      className={`relative min-h-[48px] rounded-none border font-semibold transition-all duration-200 ${
                        out ? 'cursor-not-allowed border-sand text-ink/40 line-through'
                          : tam === t ? 'border-ink bg-ink text-cream shadow-md' : 'border-ink/30 hover:-translate-y-0.5 hover:border-ink'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
              {err && <p role="alert" className="mt-2 font-semibold text-cta">Por favor, escolha um tamanho para continuar.</p>}
            </div>

            {/* Mobile: barra fixa no rodapé. Desktop: botão no fluxo. */}
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-cream p-3 md:static md:z-auto md:mt-8 md:border-0 md:bg-transparent md:p-0">
              <button onClick={addToBag} className="btn-cta w-full">
                {added ? <><CheckIcon width={20} height={20} /> Adicionada à sacola</> : `Adicionar à sacola · ${money(preco)}`}
              </button>
              {added && <button onClick={() => document.querySelector('button[aria-label^="Abrir sacola"]')?.click()} className="mt-2 w-full py-2 font-semibold underline underline-offset-2 md:text-left">Ver sacola de compras</button>}
            </div>

            {/* Dúvidas no WhatsApp */}
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER || ''}?text=${encodeURIComponent(`Olá! Tenho uma dúvida sobre a peça ${p.nome} (cód. ${p.sku}) na cor ${cor}.`)}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 flex items-center justify-center gap-2 border border-sand bg-white/70 py-2.5 text-xs font-semibold text-ink transition hover:border-[#25D366] hover:text-[#25D366]"
            >
              💬 Dúvidas sobre a peça? Falar com atendimento no WhatsApp
            </a>

            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink/75">
              <span className="inline-flex items-center gap-1.5"><PixIcon width={16} height={16} className="text-cta" /> 5% OFF no Pix</span>
              <span className="inline-flex items-center gap-1.5"><LockIcon width={16} height={16} className="text-cta" /> Compra 100% Segura</span>
              <span className="inline-flex items-center gap-1.5"><TruckIcon width={16} height={16} className="text-cta" /> Envio rápido</span>
            </div>

            {/* Simulador de frete */}
            <ShippingCalculator price={preco} />

            <div className="mt-8 border-t border-sand pt-6">
              <h2 className="font-sans text-lg font-semibold">Detalhes e Composição</h2>
              <p className="mt-2 text-ink/85 text-sm leading-relaxed">{p.descricao || `${p.nome}, em ${p.tecido}.`}</p>
              <dl className="mt-3 space-y-1.5 text-xs text-ink/80">
                <div className="flex gap-2"><dt className="font-semibold text-ink">Tecido:</dt><dd>{p.tecido}</dd></div>
                <div className="flex gap-2"><dt className="font-semibold text-ink">Modelagem:</dt><dd>Caimento confortável, costura reforçada</dd></div>
                <div className="flex gap-2"><dt className="font-semibold text-ink">Tamanhos:</dt><dd>{p.tamanhos.join(', ')}</dd></div>
                <div className="flex gap-2"><dt className="font-semibold text-ink">Cores disponíveis:</dt><dd>{p.cores.join(', ')}</dd></div>
              </dl>

              {p.beneficios?.length > 0 && (
                <div className="mt-5">
                  <h3 className="font-sans font-semibold">Por que você vai gostar</h3>
                  <ul className="mt-2 grid gap-2">
                    {p.beneficios.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-ink/85"><CheckIcon width={18} height={18} className="mt-0.5 shrink-0 text-cta" /> {b}</li>
                    ))}
                  </ul>
                </div>
              )}
              {p.cuidados && (
                <div className="mt-5 bg-sand/50 p-4">
                  <h3 className="font-sans font-semibold">Cuidados</h3>
                  <p className="mt-1 text-ink/80">{p.cuidados}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-12 md:mt-16">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-2xl">Você também pode gostar</h2>
              <Link to={`/categoria/${catSlug(p.categoria)}`} className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-cta hover:text-ink">Ver mais <ArrowIcon width={18} height={18} /></Link>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 md:gap-x-5 lg:grid-cols-5 xl:grid-cols-6">
              {related.map((x, i) => <ProductCard key={x.sku} product={x} index={i} />)}
            </div>
          </section>
        )}

        <div className="mt-12 md:mt-16">
          <Faq itens={faqProduto} />
        </div>
      </div>
      <TrustBar />
      <SizeGuideModal
        isOpen={showSizeGuide}
        onClose={() => setShowSizeGuide(false)}
        categoria={p.categoria}
        isShort={p.sku.startsWith('SM')}
      />
    </>
  );
}
