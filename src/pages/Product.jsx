import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Gallery from '../components/Gallery';
import ProductCard from '../components/ProductCard';
import Seo from '../components/Seo';
import ShippingQuote from '../components/ShippingQuote';
import SizeGuideModal from '../components/SizeGuideModal';
import KitOferta from '../components/KitOferta';
import { CheckIcon, LockIcon, PixIcon, RefreshIcon } from '../components/Icons';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { useStore } from '../context/StoreContext';
import { colorHex, swatchInk } from '../lib/colors';
import { moneyFromCents } from '../lib/format';
import { describeAttributes, findVariant, isValueAvailable, photosFor } from '../lib/variants';
import { agruparProdutos, emEstoque, estoqueTotal, irmaosDe, nomeCurto, tamanhoDoProduto } from '../lib/agrupar';
import { ehProdutoShort } from '../lib/kit';
import NotFound from './NotFound';

export default function Product() {
  const { sku } = useParams();
  const { products, bySku, status } = useProducts();
  const store = useStore();
  const { add, setOpen } = useCart();
  const p = bySku[sku];
  const [selecionado, setSelecionado] = useState({});
  const [err, setErr] = useState('');
  const [added, setAdded] = useState(false);
  const [guia, setGuia] = useState(false);
  const [sticky, setSticky] = useState(false);
  const botaoRef = useRef(null);

  useEffect(() => {
    if (!p) return;
    const inicial = {};
    for (const opcao of p.opcoes) {
      const valores = p.valores?.[opcao] || [];
      const escolhido = valores.find((valor) => isValueAvailable(p.variantes, p.opcoes, inicial, opcao, valor));
      if (!escolhido) continue;
      if (opcao === 'Cor' || valores.length === 1) inicial[opcao] = escolhido;
    }
    setSelecionado(inicial);
    setErr('');
    setAdded(false);
  }, [p]);

  useEffect(() => {
    const el = botaoRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(([entry]) => {
      setSticky(entry.boundingClientRect.top < 0 && !entry.isIntersecting);
    }, { threshold: 0.2 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [p]);

  if (status === 'loading') {
    return <div className="container-x py-12"><div className="skeleton aspect-[3/4] w-full max-w-[420px] animate-shimmer" /></div>;
  }
  if (status === 'offline') {
    return <div className="container-x py-16 text-center"><p>O catálogo ainda não está conectado ao banco da loja.</p></div>;
  }
  if (!p) return <NotFound message="Peça não encontrada." />;

  const variant = findVariant(p.variantes, p.opcoes, selecionado);
  const photos = photosFor(p.imagens, selecionado);
  const preco = variant?.precoCentavos || p.precoCentavos;
  const temEstoque = variant ? variant.estoque > 0 : p.variantes.some((item) => item.estoque > 0);
  const nomeExibicao = nomeCurto(p.nome);
  const podeComprar = Boolean(variant && variant.estoque > 0);
  const guiaShort = /short/i.test(`${p.categoria} ${p.nome}`);
  const irmaos = irmaosDe(products, p);
  const relacionados = agruparProdutos(products)
    .filter((item) => emEstoque(item) && !irmaos.some((i) => i.slug === item.slug))
    .slice(0, 4);
  const itensFrete = variant
    ? [{ variantId: variant.id, quantity: 1 }]
    : [{ productId: p.id, quantity: 1 }];
  const wa = store.whatsapp
    ? `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(`Olá! Tenho uma dúvida sobre ${nomeExibicao} (${describeAttributes(selecionado, p.opcoes) || 'sem variação escolhida'}).`)}`
    : '';

  const escolher = (opcao, valor) => {
    setSelecionado((atual) => {
      const next = { ...atual, [opcao]: valor };
      for (const nome of p.opcoes) {
        if (nome === opcao || !next[nome]) continue;
        if (!isValueAvailable(p.variantes, p.opcoes, next, nome, next[nome])) delete next[nome];
      }
      return next;
    });
    setErr('');
    setAdded(false);
  };

  const addToBag = () => {
    if (!podeComprar) {
      setErr(p.opcoes.length ? 'Escolha uma combinação que esteja em estoque.' : 'Esta peça está esgotada.');
      return;
    }
    const detalhe = describeAttributes(variant.atributos, p.opcoes);
    add({
      key: String(variant.id),
      variantId: variant.id,
      sku: p.slug,
      nome: nomeExibicao,
      detalhe: detalhe || 'Único',
      cor: variant.atributos.Cor || '',
      tam: variant.atributos.Tamanho || '',
      preco: variant.precoCentavos / 100,
      precoCentavos: variant.precoCentavos,
      qty: 1,
      max: variant.estoque,
      imagem: photos[0]?.url || '',
    });
    setAdded(true);
    setOpen(true);
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: nomeExibicao,
    sku: p.slug,
    description: p.descricao,
    brand: { '@type': 'Brand', name: 'Lisa La Belle' },
    image: photos.map((foto) => foto.url),
    offers: {
      '@type': 'Offer',
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      price: (preco / 100).toFixed(2),
      priceCurrency: 'BRL',
      availability: temEstoque ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  const tamanhos = p?.valores?.Tamanho || [];
  const botao = (
    <button type="button" onClick={addToBag} className="btn-cta w-full" disabled={Boolean(variant && variant.estoque <= 0) || !temEstoque}>
      {added ? 'Na sacola' : (!temEstoque ? 'Indisponível' : `Adicionar à sacola · ${moneyFromCents(preco)}`)}
    </button>
  );

  return (
    <>
      <Seo title={nomeExibicao} description={(p.descricao || nomeExibicao).slice(0, 160)} image={photos[0]?.url} type="product" jsonLd={jsonLd} />
      <div className="container-x pb-28 pt-6 md:pb-16 md:pt-8">
        <nav aria-label="Trilha" className="mb-6 flex flex-wrap items-center gap-2 text-muted">
          <Link to="/" className="hover:text-ink">Início</Link>
          <span aria-hidden="true">/</span>
          {p.categoriaSlug && <Link to={`/categoria/${p.categoriaSlug}`} className="hover:text-ink">{p.categoria}</Link>}
          {p.categoria && <span aria-hidden="true">/</span>}
          <span className="text-ink">{nomeExibicao}</span>
        </nav>

        <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-10">
          <Gallery photos={photos} nome={nomeExibicao} />

          <div>
            {p.categoria && <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cta">{p.categoria}</p>}
            <h1 className="mt-1 font-serif text-3xl leading-tight">{nomeExibicao}</h1>
            {irmaos.length > 1 ? (
              <div className="mt-3">
                <p className="font-semibold">Tamanho: <span className="font-normal text-cta">{tamanhoDoProduto(p) || 'escolha'}</span></p>
                <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Outros tamanhos desta peça">
                  {irmaos.map((irmao) => {
                    const tam = tamanhoDoProduto(irmao);
                    const atual = irmao.slug === p.slug;
                    const disponivel = emEstoque(irmao);
                    return (
                      <Link
                        key={irmao.slug}
                        to={`/produto/${irmao.slug}`}
                        aria-current={atual ? 'page' : undefined}
                        className={`inline-flex min-h-11 min-w-11 items-center justify-center border px-4 font-semibold ${atual ? 'border-ink bg-ink text-cream' : 'border-ink/30 bg-white'} ${disponivel ? '' : 'text-ink/50 line-through'}`}
                        title={disponivel ? `Tamanho ${tam}` : `Tamanho ${tam}, esgotado`}
                      >
                        {tam || irmao.nome}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : tamanhos.length === 1 && (
              <p className="mt-2 text-lg font-semibold">Tamanho {tamanhos[0]}</p>
            )}
            <p className="mt-3 font-serif text-3xl">{moneyFromCents(preco)}</p>
            <p className="mt-2 text-ink/75">Pix ou cartão no checkout da InfinitePay. A loja não guarda o cartão.</p>

            {p.opcoes.filter((opcao) => !(opcao === 'Tamanho' && irmaos.length > 1)).map((opcao) => (
              <div key={opcao} className="mt-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{opcao}: <span className="font-normal text-cta">{selecionado[opcao] || 'escolha'}</span></p>
                  {opcao === 'Tamanho' && (
                    <button type="button" onClick={() => setGuia(true)} className="min-h-11 font-semibold text-cta underline">
                      Guia de medidas
                    </button>
                  )}
                </div>
                <div className={`mt-3 flex flex-wrap gap-2 ${opcao === 'Cor' ? '' : ''}`} role="radiogroup" aria-label={opcao}>
                  {(p.valores[opcao] || []).map((valor) => {
                    const disponivel = isValueAvailable(p.variantes, p.opcoes, selecionado, opcao, valor);
                    const ativo = selecionado[opcao] === valor;
                    if (opcao === 'Cor' && /^sortid/i.test(valor)) {
                      return (
                        <p key={valor} className="border border-sand bg-white px-4 py-3 text-sm font-medium text-ink/80">
                          Cor sortida: as fotos mostram exemplos das cores e não há escolha de cor nesta peça.
                        </p>
                      );
                    }
                    if (opcao === 'Cor') {
                      const hex = colorHex(valor, p.coresHex);
                      return (
                        <button
                          key={valor}
                          type="button"
                          role="radio"
                          aria-checked={ativo}
                          disabled={!disponivel}
                          aria-label={disponivel ? valor : `${valor}, esgotada`}
                          title={disponivel ? valor : `${valor} esgotada`}
                          onClick={() => escolher(opcao, valor)}
                          className={`relative h-11 w-11 rounded-full border border-ink/30 disabled:cursor-not-allowed disabled:opacity-35 ${ativo ? 'ring-2 ring-cta ring-offset-2' : ''}`}
                          style={{ backgroundColor: hex }}
                        >
                          {ativo && <CheckIcon className="absolute inset-0 m-auto" width={18} height={18} style={{ color: swatchInk(hex) }} />}
                        </button>
                      );
                    }
                    const unicoValor = (p.valores[opcao] || []).length === 1;
                    return (
                      <button
                        key={valor}
                        type="button"
                        role="radio"
                        aria-checked={ativo}
                        disabled={!disponivel}
                        onClick={() => escolher(opcao, valor)}
                        className={`min-h-11 min-w-11 border px-4 font-semibold ${disponivel ? '' : 'cursor-not-allowed text-muted'} ${!disponivel && !unicoValor ? 'line-through' : ''} ${ativo ? 'border-ink bg-ink text-cream' : 'border-ink/30 bg-white'}`}
                      >
                        {valor}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {variant && (
              <p className="mt-4 font-semibold">{variant.estoque > 0 ? `${variant.estoque} ${variant.estoque === 1 ? 'peça' : 'peças'} em estoque nesta combinação` : 'Indisponível nesta combinação'}</p>
            )}
            {!variant && p.opcoes.length > 0 && (
              <p className="mt-4 text-muted">
                Escolha as opções para ver o estoque da combinação.
                {estoqueTotal(p) > 0 && <> Total da peça: <strong className="text-ink">{estoqueTotal(p)} em estoque</strong>.</>}
              </p>
            )}
            {err && <p role="alert" className="mt-3 font-semibold text-cta">{err}</p>}

            <div ref={botaoRef} className="mt-4">{botao}</div>

            {ehProdutoShort(p) && <KitOferta product={p} add={add} setOpen={setOpen} />}

            <div className="mt-4 space-y-3 border border-sand bg-white p-3">
              <ShippingQuote items={itensFrete} />
              <ul className="grid gap-2 text-sm">
                <li className="flex items-center gap-2"><PixIcon width={18} height={18} className="text-cta" /> Pix e cartão pela InfinitePay</li>
                <li className="flex items-center gap-2"><LockIcon width={18} height={18} className="text-cta" /> A loja não guarda o cartão</li>
                <li className="flex items-center gap-2">
                  <RefreshIcon width={18} height={18} className="text-cta" />
                  <span>Troca ou desistência em até 7 dias. <Link to="/trocas" className="font-semibold text-cta underline">Ver trocas</Link></span>
                </li>
              </ul>
            </div>

            {store.mercadoLivreUrl && (
              <a href={store.mercadoLivreUrl} target="_blank" rel="noreferrer" className="btn-ghost mt-4 w-full">
                Comprar no Mercado Livre
              </a>
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="mt-3 flex min-h-12 items-center justify-center border border-sand text-sm font-semibold">
                Dúvida sobre esta peça no WhatsApp
              </a>
            )}

            <div className="mt-10 divide-y divide-sand border-y border-sand">
              {[
                ['Descrição', <p key="d" className="whitespace-pre-line">{p.descricao || 'A loja ainda não publicou a descrição.'}</p>],
                ['Composição', <p key="c">{p.composicao || 'A loja ainda não publicou a composição desta peça.'}</p>],
                ['Cuidados', <p key="u">{p.cuidados || 'A loja ainda não publicou os cuidados desta peça.'}</p>],
                ['Trocas', <p key="t">Em compra pela internet, você pode desistir em até 7 dias depois de receber o produto, pelo Código de Defesa do Consumidor. <Link to="/trocas" className="font-semibold text-cta underline">Página de trocas</Link></p>],
              ].map(([titulo, corpo]) => (
                <details key={titulo} className="group py-1">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold">
                    {titulo}
                    <span aria-hidden="true" className="text-cta">+</span>
                  </summary>
                  <div className="pb-4 text-muted">{corpo}</div>
                </details>
              ))}
            </div>
          </div>
        </div>

        {relacionados.length > 0 && (
          <section className="mt-16" aria-labelledby="relacionados">
            <h2 id="relacionados" className="font-serif text-3xl">Você também pode gostar</h2>
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {relacionados.map((item, index) => <ProductCard key={item.slug} product={item} index={index} />)}
            </div>
          </section>
        )}
      </div>

      <div className={`fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-cream px-3 py-2 md:hidden ${sticky ? '' : 'hidden'}`}>
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 font-semibold">{moneyFromCents(preco)}</p>
          <button type="button" onClick={addToBag} className="btn-cta shrink-0 px-4" disabled={!temEstoque || Boolean(variant && variant.estoque <= 0)}>
            {added ? 'Na sacola' : (!temEstoque ? 'Indisponível' : 'Adicionar')}
          </button>
        </div>
      </div>

      <SizeGuideModal isOpen={guia} onClose={() => setGuia(false)} tipo={guiaShort ? 'short' : 'geral'} medidas={p.medidas || ''} />
    </>
  );
}
