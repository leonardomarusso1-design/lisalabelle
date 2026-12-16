import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Reveal from '../components/Reveal';
import Seo from '../components/Seo';
import TrustBar from '../components/TrustBar';
import Marquee from '../components/Marquee';
import BannerCarrossel from '../components/BannerCarrossel';
import CategoriasBolinhas from '../components/CategoriasBolinhas';
import { ArrowIcon, InstagramIcon } from '../components/Icons';
import { useProducts } from '../context/ProductsContext';
import { INSTAGRAM_URL, STORE_DESCRIPTION, STORE_NAME } from '../config';
import { moneyFromCents } from '../lib/format';
import { agruparProdutos, emEstoque, estoqueTotal } from '../lib/agrupar';
import { textoContagem } from '../lib/colecoes';
import { KIT_PRECO_CENTAVOS, ehProdutoShort } from '../lib/kit';
import { fotoProps } from '../lib/fotos';

const FAIXA = [
  'Da coragem, ao estilo!',
  'Casual & essencial',
  'Pix e cartão',
  'Troca em até 7 dias',
  'Envio para todo o Brasil',
];

const EDITORIAL = '/fotos/camisolas/curta-preta-m-1.webp';
const FOTO_KIT = '/fotos/kits/kit-verde-preto-cinza.webp';

function Foto({ src, alt, className, priority = false }) {
  return (
    <img
      {...fotoProps(src)}
      alt={alt}
      className={className}
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
    />
  );
}

export default function Home() {
  const { products, status } = useProducts();

  // Vitrine agrupada (P/M/G viram um card) e só com o que dá pra comprar.
  const agrupados = useMemo(() => agruparProdutos(products), [products]);
  const disponiveis = agrupados.filter(emEstoque);
  const unidades = disponiveis.reduce((sum, product) => sum + estoqueTotal(product), 0);
  const produtoShort = disponiveis.find(ehProdutoShort) || null;
  // Destaque do kit aparece na hora; só some se o catálogo confirmar
  // que o short saiu de estoque.
  const mostrarKit = status !== 'ready' || Boolean(produtoShort);
  const precoShort = produtoShort?.precoCentavos || 3190;
  const economiaKit = precoShort * 3 - KIT_PRECO_CENTAVOS;

  return (
    <>
      <Seo
        title="Da coragem, ao estilo! Casual & essencial"
        description={STORE_DESCRIPTION}
        image={EDITORIAL}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'OnlineStore',
          name: STORE_NAME,
          description: STORE_DESCRIPTION,
          inLanguage: 'pt-BR',
          sameAs: [INSTAGRAM_URL],
        }}
      />

      <h1 className="sr-only">Lisa La Belle — camisolas, conjuntos e shorts. Da coragem, ao estilo!</h1>
      {/* Banner e bolinhas são estáticos: aparecem sem esperar a API. */}
      <BannerCarrossel />
      <CategoriasBolinhas
        agrupadosEmEstoque={disponiveis}
        status={status}
        produtoShort={produtoShort}
      />

      <Reveal as="section" className="container-x pb-10 pt-2 md:pb-14" aria-labelledby="em-estoque">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="em-estoque" className="scroll-mt-28 font-serif text-3xl md:text-4xl">Em estoque agora</h2>
            <p className="mt-1 text-ink/75">
              {status === 'ready' && disponiveis.length > 0
                ? `${textoContagem({ modelos: disponiveis.length, unidades })}. Só aparece aqui o que dá pra comprar hoje.`
                : 'Só aparece aqui o que dá pra comprar hoje.'}
            </p>
          </div>
          <Link to="/produtos" className="inline-flex min-h-11 items-center font-semibold text-cta underline">
            Ver o catálogo completo
          </Link>
        </div>

        {status === 'loading' && (
          <div
            className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4"
            aria-label="Carregando peças"
          >
            {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        )}

        {status === 'ready' && disponiveis.length > 0 && (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {disponiveis.map((product, index) => (
              <ProductCard key={product.slug} product={product} index={index} />
            ))}
          </div>
        )}

        {status === 'ready' && disponiveis.length === 0 && (
          <div className="mt-8 border border-sand bg-white p-6 text-center">
            <p className="text-lg font-semibold">Nenhuma peça em estoque neste momento.</p>
            <p className="mt-2 text-ink/75">A gente avisa no Instagram quando chegar peça nova.</p>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="btn-cta mt-5">
              <InstagramIcon width={18} height={18} /> Seguir @lisalabelleofc
            </a>
          </div>
        )}

        {status === 'offline' && (
          <p className="mt-8 border border-sand bg-white p-6 text-center">
            O catálogo ainda não está conectado neste ambiente. Chama a gente no Instagram que a gente te mostra as peças.
          </p>
        )}
        {status === 'error' && (
          <p className="mt-8 border border-sand bg-white p-6 text-center">
            Não foi possível carregar as peças. Atualize a página em instantes.
          </p>
        )}
      </Reveal>

      {mostrarKit && (
        <Reveal as="section" className="container-x pb-10 md:pb-14" aria-labelledby="kit-destaque">
          <div className="grid overflow-hidden rounded-2xl border border-sand bg-white shadow-sm md:grid-cols-2">
            <div className="relative aspect-[4/3] bg-sand md:aspect-auto md:min-h-[320px]">
              <Foto
                src={FOTO_KIT}
                alt="Kit com três shorts tactel masculino nas cores verde, preto e cinza."
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              {economiaKit > 0 && (
                <span className="absolute left-4 top-4 bg-cta px-3 py-1 font-bold text-cream">
                  Economize {moneyFromCents(economiaKit)}
                </span>
              )}
            </div>
            <div className="flex flex-col justify-center p-6 md:p-10">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-cta">Masculino</p>
              <h2 id="kit-destaque" className="mt-2 font-serif text-3xl leading-tight md:text-4xl">
                Kit com 3 shorts tactel por {moneyFromCents(KIT_PRECO_CENTAVOS)}
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-ink/80">
                Separados, os 3 sairiam por {moneyFromCents(precoShort * 3)}
                {' '}({moneyFromCents(precoShort)} cada). No kit você escolhe o
                tamanho e as cores vão variadas, conforme o estoque.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/produto/SM01#kit" className="btn-cta">
                  Montar meu kit <ArrowIcon width={18} height={18} />
                </Link>
                <Link to="/categoria/masculino" className="btn-ghost">
                  Ver masculino
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      )}

      <Marquee items={FAIXA} className="bg-rose-gradient py-2.5 text-sm font-semibold text-cream shadow-sm" />

      <TrustBar />

      <Reveal as="section" className="container-x py-10 md:py-14">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="order-2 lg:order-1">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-cta">Lisa La Belle</p>
            <h2 className="mt-2 font-serif text-4xl leading-tight">Menos complicação. Mais você.</h2>
            <p className="mt-4 text-lg leading-relaxed text-ink/80">
              A curadoria fica nas peças simples, versáteis e fáceis de vestir.
              O que está à venda aparece com foto, tamanho, preço e estoque reais —
              sem peça de enfeite na vitrine.
            </p>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="btn-ghost mt-6">
              <InstagramIcon width={18} height={18} /> Ver os bastidores no Instagram
            </a>
          </div>
          <div className="order-1 aspect-[4/5] overflow-hidden rounded-2xl bg-sand sm:aspect-[5/4] lg:order-2 lg:aspect-[4/5]">
            <Foto
              src={EDITORIAL}
              alt="Modelo veste o conjunto curto preto, blusinha de renda e shortinho."
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>
      </Reveal>

      <Newsletter />
    </>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [estado, setEstado] = useState('');
  const [mensagem, setMensagem] = useState('');

  const enviar = async (event) => {
    event.preventDefault();
    setEstado('enviando');
    setMensagem('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEstado('erro');
        setMensagem(data.erro || 'Não foi possível guardar o e-mail.');
        return;
      }
      setEstado('ok');
      setMensagem(data.mensagem || 'E-mail guardado.');
      setEmail('');
    } catch {
      setEstado('erro');
      setMensagem('Não foi possível guardar o e-mail.');
    }
  };

  return (
    <section className="border-t border-sand bg-white">
      <div className="container-x grid gap-6 py-10 md:grid-cols-2 md:items-center md:py-12">
        <div>
          <h2 className="font-serif text-3xl">Peça nova, a gente te avisa.</h2>
          <p className="mt-2 text-ink/75">
            Deixe o e-mail para saber quando entrar peça nova em estoque.
            Sem spam: só aviso de peça nova, e você pode sair quando quiser.
          </p>
        </div>
        <form onSubmit={enviar} className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="newsletter-email">E-mail</label>
          <input
            id="newsletter-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="seu e-mail"
            autoComplete="email"
            className="min-h-12 flex-1 rounded-sm border border-sand bg-cream px-3"
          />
          <button type="submit" className="btn-cta" disabled={estado === 'enviando'}>
            {estado === 'enviando' ? 'Guardando…' : 'Quero ser avisada'}
          </button>
        </form>
        {mensagem && <p className="md:col-start-2" role="status">{mensagem}</p>}
      </div>
    </section>
  );
}
