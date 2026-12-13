import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Crossfade from '../components/Crossfade';
import ProductImage from '../components/ProductImage';
import Seo from '../components/Seo';
import Faq from '../components/Faq';
import TrustBar from '../components/TrustBar';
import SizeGuideModal from '../components/SizeGuideModal';
import { CheckIcon, LockIcon } from '../components/Icons';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { useStore } from '../context/StoreContext';
import { catSlug, moneyFromCents } from '../lib/format';
import { colorHex } from '../lib/colors';
import { describeAttributes, findVariant, isValueAvailable, photosFor } from '../lib/variants';
import NotFound from './NotFound';

export default function Product() {
  const { sku } = useParams();
  const { bySku, status } = useProducts();
  const store = useStore();
  const { add, setOpen } = useCart();
  const p = bySku[sku];
  const [selecionado, setSelecionado] = useState({});
  const [view, setView] = useState(0);
  const [err, setErr] = useState('');
  const [added, setAdded] = useState(false);
  const [guia, setGuia] = useState(false);

  useEffect(() => {
    if (!p) return;
    const inicial = {};
    if (p.opcoes.includes('Cor')) {
      const cor = (p.valores.Cor || []).find((valor) => isValueAvailable(p.variantes, p.opcoes, {}, 'Cor', valor));
      if (cor) inicial.Cor = cor;
    }
    setSelecionado(inicial);
    setView(0);
    setErr('');
    setAdded(false);
  }, [p]);

  if (status === 'loading') {
    return <div className="container-x py-12"><div className="skeleton aspect-[4/5] max-w-xl animate-shimmer" /></div>;
  }
  if (status === 'offline') {
    return <div className="container-x py-16 text-center"><p>O catálogo ainda não está conectado ao banco da loja.</p></div>;
  }
  if (!p) return <NotFound message="Peça não encontrada." />;

  const variant = findVariant(p.variantes, p.opcoes, selecionado);
  const photos = photosFor(p.imagens, selecionado);
  const corAtual = selecionado.Cor || '';
  const preco = variant?.precoCentavos || p.precoCentavos;
  const wa = store.whatsapp
    ? `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(`Olá! Tenho uma dúvida sobre ${p.nome} (${describeAttributes(selecionado, p.opcoes) || 'sem variação escolhida'}).`)}`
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
    setView(0);
    setErr('');
    setAdded(false);
  };

  const addToBag = () => {
    if (!variant || variant.estoque <= 0) {
      setErr(p.opcoes.length ? 'Escolha uma combinação que esteja em estoque.' : 'Esta peça está esgotada.');
      return;
    }
    const detalhe = describeAttributes(variant.atributos, p.opcoes);
    add({
      key: String(variant.id),
      variantId: variant.id,
      sku: p.slug,
      nome: p.nome,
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
    name: p.nome,
    sku: p.slug,
    description: p.descricao,
    brand: { '@type': 'Brand', name: 'Lisa La Belle' },
    image: photos.map((foto) => foto.url),
    offers: {
      '@type': 'Offer',
      price: (preco / 100).toFixed(2),
      priceCurrency: 'BRL',
      availability: (variant ? variant.estoque : p.variantes.some((item) => item.estoque > 0))
        ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <Seo title={p.nome} description={p.descricao.slice(0, 160)} image={photos[0]?.url || '/fotos/short/preto.webp'} type="product" jsonLd={jsonLd} />
      <div className="container-x pb-28 pt-4 md:pb-10 md:pt-6">
        <nav aria-label="Trilha" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-ink/70">
          <Link to="/" className="hover:text-cta">Início</Link>
          <span aria-hidden="true">/</span>
          {p.categoria && <Link to={`/categoria/${catSlug(p.categoria)}`} className="hover:text-cta">{p.categoria}</Link>}
          {p.categoria && <span aria-hidden="true">/</span>}
          <span className="text-ink">{p.nome}</span>
        </nav>

        <div className="grid-12 gap-y-8">
          <div className="col-span-12 lg:col-span-7">
            <div className="flex flex-col gap-3 lg:flex-row-reverse lg:items-start">
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px] overflow-hidden bg-sand shadow-sm">
                <Crossfade id={`${corAtual}|${view}`}>
                  <ProductImage product={p} color={corAtual} view={photos.length ? view : 0} priority />
                </Crossfade>
                {!photos.length && (
                  <span className="absolute left-3 top-3 bg-cream/95 px-2 py-1 text-xs font-semibold">Foto em breve</span>
                )}
                {corAtual && <span className="absolute bottom-3 right-3 bg-cream/90 px-3 py-1.5 text-sm font-semibold shadow-sm">{corAtual}</span>}
              </div>
              {photos.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1 lg:w-24 lg:flex-col">
                  {photos.map((foto, i) => (
                    <button
                      key={foto.url}
                      onClick={() => setView(i)}
                      aria-label={`Ver foto ${i + 1}`}
                      aria-current={view === i}
                      className={`aspect-[4/5] w-20 shrink-0 overflow-hidden bg-sand lg:w-full ${view === i ? 'ring-2 ring-cta ring-offset-2' : 'opacity-70'}`}
                    >
                      <img src={foto.url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="col-span-12 lg:col-span-5">
            {p.categoria && <p className="font-semibold uppercase tracking-widest text-cta">{p.categoria}</p>}
            <h1 className="mt-1 font-serif text-2xl font-bold md:text-3xl">{p.nome}</h1>
            <p className="mt-4 font-serif text-3xl font-bold">{moneyFromCents(preco)}</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-ink/75">
              <LockIcon width={16} height={16} className="text-cta" /> Pagamento seguro pela InfinitePay
            </p>

            {p.opcoes.map((opcao) => (
              <div key={opcao} className="mt-6">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{opcao}: <span className="font-normal text-cta">{selecionado[opcao] || 'escolha'}</span></p>
                  {opcao === 'Tamanho' && (
                    <button type="button" onClick={() => setGuia(true)} className="text-xs font-semibold text-cta underline">
                      Ver tamanhos
                    </button>
                  )}
                </div>
                <div className={`mt-2.5 flex flex-wrap gap-2 ${opcao === 'Cor' ? '' : 'grid grid-cols-2 sm:grid-cols-4'}`} role="radiogroup" aria-label={opcao}>
                  {(p.valores[opcao] || []).map((valor) => {
                    const disponivel = isValueAvailable(p.variantes, p.opcoes, selecionado, opcao, valor);
                    const ativo = selecionado[opcao] === valor;
                    if (opcao === 'Cor') {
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
                          className={`relative h-11 w-11 rounded-full border border-ink/20 disabled:cursor-not-allowed disabled:opacity-35 ${ativo ? 'ring-2 ring-cta ring-offset-2' : ''}`}
                          style={{ backgroundColor: colorHex(valor) }}
                        >
                          {ativo && <CheckIcon className="absolute inset-0 m-auto text-cream" width={18} height={18} />}
                        </button>
                      );
                    }
                    return (
                      <button
                        key={valor}
                        type="button"
                        role="radio"
                        aria-checked={ativo}
                        disabled={!disponivel}
                        onClick={() => escolher(opcao, valor)}
                        className={`min-h-12 border px-2 font-semibold ${disponivel ? '' : 'cursor-not-allowed text-ink/35 line-through'} ${ativo ? 'border-ink bg-ink text-cream' : 'border-ink/30'}`}
                      >
                        {valor}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {variant && variant.estoque > 0 && variant.estoque < 10 && (
              <p className="mt-4 text-sm font-semibold text-cta">{variant.estoque} em estoque</p>
            )}
            {err && <p role="alert" className="mt-3 font-semibold text-cta">{err}</p>}

            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-cream p-3 md:static md:mt-8 md:border-0 md:bg-transparent md:p-0">
              <button type="button" onClick={addToBag} className="btn-cta w-full" disabled={Boolean(variant && variant.estoque <= 0)}>
                {added ? 'Na sacola' : `Adicionar à sacola · ${moneyFromCents(preco)}`}
              </button>
            </div>

            {store.mercadoLivreUrl && (
              <a href={store.mercadoLivreUrl} target="_blank" rel="noreferrer" className="btn-ghost mt-3 w-full">
                Comprar no Mercado Livre
              </a>
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="mt-3 flex min-h-12 items-center justify-center border border-sand text-sm font-semibold">
                Dúvida sobre esta peça no WhatsApp
              </a>
            )}

            <div className="mt-8 border-t border-sand pt-6">
              <h2 className="text-lg font-semibold">Descrição</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/85">{p.descricao}</p>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <Faq itens={[
            { pergunta: 'Como sei se tem o meu tamanho?', resposta: 'Escolha a cor. Os tamanhos sem estoque ficam riscados e não entram na sacola.' },
            { pergunta: 'Onde eu pago?', resposta: 'Na sacola, em Finalizar compra. O pagamento abre no checkout da InfinitePay.' },
          ]} />
        </div>
      </div>
      <TrustBar />
      <SizeGuideModal isOpen={guia} onClose={() => setGuia(false)} />
    </>
  );
}
