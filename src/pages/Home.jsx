import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Reveal from '../components/Reveal';
import Seo from '../components/Seo';
import TrustBar from '../components/TrustBar';
import Marquee from '../components/Marquee';
import { ArrowIcon, InstagramIcon } from '../components/Icons';
import { useProducts } from '../context/ProductsContext';
import { INSTAGRAM_URL, STORE_DESCRIPTION, STORE_NAME } from '../config';
import { moneyFromCents } from '../lib/format';
import { agruparProdutos, emEstoque } from '../lib/agrupar';
import { fotoProps } from '../lib/fotos';

const FAIXA = [
  'Da coragem, ao estilo!',
  'Casual & essencial',
  'Pix e cartão',
  'Troca em até 7 dias',
  'Envio para todo o Brasil',
];

const EDITORIAL = '/fotos/camisolas/curta-preta-m-1.webp';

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
  const menorPreco = disponiveis.length
    ? Math.min(...disponiveis.map((p) => p.precoCentavos).filter(Boolean))
    : null;
  const destaque = disponiveis.find((p) => p.imagens?.length) || null;
  const fotoDestaque = destaque?.imagens?.[0];

  const categoriasComEstoque = useMemo(() => {
    const mapa = new Map();
    for (const produto of disponiveis) {
      if (!produto.categoriaSlug) continue;
      const atual = mapa.get(produto.categoriaSlug) || {
        nome: produto.categoria, slug: produto.categoriaSlug, imagem: '', pecas: 0,
      };
      atual.pecas += 1;
      if (!atual.imagem && produto.imagens?.[0]?.url) atual.imagem = produto.imagens[0].url;
      mapa.set(produto.categoriaSlug, atual);
    }
    return [...mapa.values()];
  }, [disponiveis]);

  return (
    <>
      <Seo
        title="Da coragem, ao estilo! Casual & essencial"
        description={STORE_DESCRIPTION}
        image={fotoDestaque?.url || EDITORIAL}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'OnlineStore',
          name: STORE_NAME,
          description: STORE_DESCRIPTION,
          inLanguage: 'pt-BR',
          sameAs: [INSTAGRAM_URL],
        }}
      />

      <section className="bg-luxury-gradient border-b border-sand/60">
        <div className="container-x grid items-center gap-8 py-8 md:py-12 lg:grid-cols-2 lg:gap-14">
          <div className="order-2 max-w-xl lg:order-1">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-cta">Da coragem, ao estilo!</p>
            <h1 className="mt-3 font-serif text-4xl leading-tight md:text-5xl">
              Camisolas, conjuntos e shorts para o dia a dia.
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-ink/80">
              Casual &amp; essencial: peças simples, confortáveis e fáceis de vestir,
              com foto, tamanho e estoque reais.
              {menorPreco != null && (
                <> Peças em estoque <strong>a partir de {moneyFromCents(menorPreco)}</strong>.</>
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#em-estoque" className="btn-cta">
                Ver peças em estoque <ArrowIcon width={18} height={18} />
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="btn-ghost">
                <InstagramIcon width={18} height={18} /> @lisalabelleofc
              </a>
            </div>
            <p className="mt-6 text-sm font-medium text-ink/75">
              Pix e cartão pela InfinitePay · Troca em até 7 dias · Envio para todo o Brasil
            </p>
            {status === 'offline' && (
              <p className="mt-4 text-ink/75">O catálogo ainda não está conectado neste ambiente. Chama a gente no Instagram que a gente te mostra as peças.</p>
            )}
            {status === 'error' && (
              <p className="mt-4">Não foi possível carregar as peças. Atualize a página em instantes.</p>
            )}
          </div>

          <div className="order-1 lg:order-2">
            {destaque && fotoDestaque ? (
              <Link to={`/produto/${destaque.slug}`} className="group block">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-sand sm:aspect-[5/4] lg:aspect-[4/5]">
                  <Foto
                    src={fotoDestaque.url}
                    alt={fotoDestaque.alt || destaque.nome}
                    className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                    priority
                  />
                  <span className="absolute bottom-4 left-4 rounded-sm bg-cream/95 px-4 py-2 shadow-md">
                    <span className="block font-semibold leading-tight">{destaque.nome}</span>
                    <span className="block text-sm font-medium text-ink/75">
                      {moneyFromCents(destaque.precoCentavos)} · em estoque
                    </span>
                  </span>
                </div>
              </Link>
            ) : (
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-sand sm:aspect-[5/4] lg:aspect-[4/5]">
                <Foto
                  src={EDITORIAL}
                  alt="Modelo veste conjunto curto preto da Lisa La Belle."
                  className="h-full w-full object-cover object-center"
                  priority
                />
              </div>
            )}
          </div>
        </div>
      </section>

      <Marquee items={FAIXA} className="bg-rose-gradient py-2.5 text-sm font-semibold text-cream shadow-sm" />

      <Reveal as="section" className="container-x py-10 md:py-14" aria-labelledby="em-estoque">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="em-estoque" className="scroll-mt-28 font-serif text-3xl md:text-4xl">Em estoque agora</h2>
            <p className="mt-1 text-ink/75">Só aparece aqui o que dá pra comprar hoje.</p>
          </div>
          <Link to="/produtos" className="inline-flex min-h-11 items-center font-semibold text-cta underline">
            Ver o catálogo completo
          </Link>
        </div>

        {status === 'loading' && (
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        )}

        {status === 'ready' && disponiveis.length > 0 && (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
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
      </Reveal>

      {categoriasComEstoque.length > 0 && (
        <Reveal as="section" className="container-x pb-10 md:pb-14" aria-labelledby="categorias-titulo">
          <h2 id="categorias-titulo" className="font-serif text-3xl">Comprar por categoria</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
            {categoriasComEstoque.map((cat) => (
              <Link
                key={cat.slug}
                to={`/categoria/${cat.slug}`}
                className="group overflow-hidden rounded-2xl border border-sand bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                {cat.imagem && (
                  <div className="aspect-[4/3] w-full overflow-hidden bg-sand">
                    <Foto
                      src={cat.imagem}
                      alt={cat.nome}
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="p-4">
                  <span className="font-serif text-2xl">{cat.nome}</span>
                  <span className="mt-1 block text-sm font-medium text-ink/75">
                    {cat.pecas} {cat.pecas === 1 ? 'peça' : 'peças'} em estoque
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Reveal>
      )}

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
