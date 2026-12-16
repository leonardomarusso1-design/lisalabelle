import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Reveal from '../components/Reveal';
import Seo from '../components/Seo';
import TrustBar from '../components/TrustBar';
import Marquee from '../components/Marquee';
import { ArrowIcon } from '../components/Icons';
import { useProducts } from '../context/ProductsContext';
import { STORE_DESCRIPTION, STORE_NAME } from '../config';
import { fotoProps } from '../lib/fotos';

const FAIXA = [
  'Black Friday',
  'Kits de shorts',
  'Pix e cartão',
  'Envio para todo o Brasil',
  'Estoque limitado',
];

const SLOTS = [
  { nome: 'Shorts', slug: 'shorts' },
  { nome: 'Feminino', slug: 'feminino' },
  { nome: 'Masculino', slug: 'masculino' },
  { nome: 'Camisolas', slug: 'camisolas' },
  { nome: 'Joias', slug: 'joias' },
  { nome: 'Kits', slug: 'kits' },
];

const HERO = '/fotos/camisolas/longa-vermelha-m-1.webp';
const EDITORIAL = '/fotos/camisolas/curta-preta-m-1.webp';
const CAPA_CAMISOLAS = '/fotos/camisolas/curta-rosa-p-1.webp';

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
  const { products, status, categorias } = useProducts();
  const camisolas = products.filter((item) => item.categoriaSlug === 'camisolas');
  const cards = SLOTS.map((slot) => {
    const real = categorias.find((cat) => cat.slug === slot.slug);
    const fotoEditorial = slot.slug === 'camisolas' ? CAPA_CAMISOLAS : '';
    return {
      ...slot,
      imagem: slot.slug === 'camisolas' ? fotoEditorial : (real?.imagem || ''),
      emBreve: !real,
      to: `/categoria/${slot.slug}`,
    };
  });

  return (
    <>
      <Seo
        title="Vista o seu ritmo"
        description={STORE_DESCRIPTION}
        image={HERO}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'OnlineStore',
          name: STORE_NAME,
          description: STORE_DESCRIPTION,
          inLanguage: 'pt-BR',
        }}
      />

      {/* BANNER PANORÂMICO — largura total sem cortes */}
      <section aria-label="Oferta Black Friday" className="bg-dark-luxury">
        <Link to="/categoria/shorts" className="group relative block w-full overflow-hidden">
          <img
            src="/banners/black-friday-kit-panoramic-v2.webp"
            alt="Black Friday: kit com 3 shorts masculinos tactel por R$ 67,90"
            width="1920"
            height="480"
            className="block w-full h-auto max-h-[420px] object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.015]"
            fetchPriority="high"
          />
          <span className="absolute bottom-5 right-6 hidden items-center gap-2 rounded-sm bg-cream/95 px-6 py-3 text-xs font-bold uppercase tracking-wider text-ink shadow-xl backdrop-blur-sm transition-all duration-300 group-hover:-translate-y-1 md:inline-flex">
            Ver oferta <ArrowIcon width={16} height={16} />
          </span>
        </Link>
      </section>

      <section className="bg-luxury-gradient border-b border-sand/60 py-8 md:py-14">
        <div className="container-x">
        {status === 'offline' && (
          <p className="mb-6 text-center text-muted">O catálogo fica no banco da loja e ainda não está conectado neste ambiente.</p>
        )}
        {status === 'error' && <p className="mb-6 text-center">Não foi possível carregar as peças. Atualize a página em instantes.</p>}
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="order-2 max-w-xl lg:order-1">
            <span className="inline-block rounded-full bg-cta/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-cta">Coleção Lisa La Belle</span>
            <h1 className="mt-3 font-serif text-4xl leading-tight md:text-5xl">Vista o seu ritmo.</h1>
            <p className="mt-4 text-lg text-muted leading-relaxed">Peças versáteis, confortáveis e fáceis de combinar para a vida real.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/produtos" className="btn-cta">Comprar agora <ArrowIcon width={18} height={18} /></Link>
              <Link to="/categoria/camisolas" className="btn-ghost">Conhecer a coleção</Link>
            </div>
            <p className="mt-6 text-sm text-muted">✓ Curadoria real · ✓ Compra segura · ✓ Envio nacional</p>
          </div>
          <div className="order-1 flex h-[52vh] items-center justify-center md:h-[62vh] lg:order-2">
            <Foto
              src={HERO}
              alt="Modelo veste a camisola longa vermelha, peça inteira à mostra."
              className="h-full w-full rounded-sm object-contain drop-shadow-md"
              priority
            />
          </div>
        </div>
        </div>
      </section>

      <Marquee items={FAIXA} className="bg-rose-gradient py-2.5 text-sm font-semibold text-cream shadow-sm" />

      <Reveal as="section" className="container-x py-8 md:py-12" aria-labelledby="categorias-titulo">
        <div className="text-center mb-6">
          <h2 id="categorias-titulo" className="font-serif text-2xl md:text-3xl">Explore por Categoria</h2>
          <p className="mt-1 text-sm text-muted">Encontre o estilo ideal para cada momento</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {cards.map((card) => (
            <Link
              key={card.slug}
              to={card.to}
              className="group flex flex-col items-center justify-center gap-2.5 rounded-xl border border-sand bg-white/80 p-4 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-cta/50 hover:shadow-md"
            >
              {card.imagem ? (
                <div className="h-16 w-16 overflow-hidden rounded-full border border-sand bg-cream p-0.5">
                  <Foto src={card.imagem} alt={card.nome} className="h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-110" />
                </div>
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-sand bg-sand/30 text-lg text-cta">✨</div>
              )}
              <span className="leading-tight">
                <span className="block font-semibold text-ink group-hover:text-cta transition-colors">{card.nome}</span>
                {card.emBreve && <span className="mt-0.5 inline-block rounded bg-sand/60 px-2 py-0.5 text-[10px] font-medium text-muted">Em breve</span>}
              </span>
            </Link>
          ))}
        </div>
      </Reveal>

      <Reveal as="section" className="container-x py-8 md:py-12">
        <div className="flex items-end justify-between gap-4">
          <h2 id="destaques-titulo" className="font-serif text-3xl">À venda</h2>
          <Link to="/produtos" className="font-semibold text-cta underline">Ver tudo</Link>
        </div>
        {status === 'loading' && (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        )}
        {status === 'ready' && products.length > 0 && (
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4">
            {products.map((product, index) => <ProductCard key={product.slug} product={product} index={index} />)}
          </div>
        )}
        {status === 'ready' && products.length === 0 && (
          <p className="mt-6 text-muted">Nenhuma peça publicada agora.</p>
        )}
      </Reveal>

      <section className="bg-ink text-cream" aria-labelledby="black-friday">
        <div className="container-x grid gap-6 py-10 md:grid-cols-[1.4fr_1fr] md:py-12">
          <div>
            <p className="text-sm font-semibold tracking-[0.18em] text-gold">Temporada</p>
            <h2 id="black-friday" className="mt-2 font-serif text-4xl text-cream">Black Friday</h2>
            <p className="mt-3 max-w-xl text-cream/85">Campanha da temporada, com fundo escuro e detalhe dourado. As peças e os preços continuam os do catálogo. O pagamento segue no checkout da InfinitePay.</p>
          </div>
          <div className="flex items-end">
            <Link to="/categoria/shorts" className="btn-cta bg-gold text-ink hover:bg-cream">Ver os shorts</Link>
          </div>
        </div>
      </section>

      <TrustBar />

      <Reveal as="section" className="container-x py-10 md:py-14">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <h2 className="font-serif text-4xl leading-tight">Menos complicação. Mais você.</h2>
            <p className="mt-4 text-lg text-muted">A curadoria fica nas peças simples, versáteis e fáceis de vestir. Short, camisola, conjunto: o que está à venda aparece com foto, tamanho e preço reais.</p>
          </div>
          <div className="order-1 flex h-[60vh] items-center justify-center lg:order-2">
            <Foto
              src={EDITORIAL}
              alt="Modelo veste o conjunto curto preto, blusinha de renda e shortinho."
              className="h-full w-full object-contain"
            />
          </div>
        </div>
      </Reveal>

      <Reveal as="section" className="container-x pb-10 md:pb-14">
        <h2 className="font-serif text-3xl">Coleções</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="card-lift overflow-hidden rounded-2xl border border-sand bg-white">
            <Foto
              src={CAPA_CAMISOLAS}
              alt="Conjunto curto rosa pink, blusinha de renda e shortinho."
              className="h-56 w-full bg-cream object-contain md:h-64"
            />
            <div className="p-4">
              <h3 className="font-serif text-2xl">Camisolas</h3>
              <p className="mt-1 text-muted">{camisolas.length ? `${camisolas.length} peças publicadas, cada uma no seu tamanho.` : 'As peças entram no catálogo quando a loja publicar.'}</p>
              <Link to="/categoria/camisolas" className="mt-3 inline-flex min-h-11 items-center font-semibold text-cta">Ver camisolas</Link>
            </div>
          </article>
          <article className="card-lift flex flex-col justify-between rounded-2xl border border-sand bg-white p-5">
            <div>
              <h3 className="font-serif text-2xl">Joias</h3>
              <p className="mt-2 text-muted">Em breve. As fotos e os dados chegam pelo painel, sem preço inventado.</p>
            </div>
            <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-gold">Em breve</p>
          </article>
          <article className="card-lift rounded-2xl border border-sand bg-white p-5">
            <h3 className="font-serif text-2xl">Novidades</h3>
            <ul className="mt-3 space-y-2">
              {products.slice(0, 4).map((product) => (
                <li key={product.slug}>
                  <Link to={`/produto/${product.slug}`} className="inline-flex min-h-11 items-center font-semibold hover:text-cta">{product.nome}</Link>
                </li>
              ))}
              {products.length === 0 && <li className="text-muted">Assim que houver peça publicada, ela aparece aqui.</li>}
            </ul>
          </article>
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
          <h2 className="font-serif text-3xl">Novidades bonitas, sem excesso.</h2>
          <p className="mt-2 text-muted">Deixe o e-mail se quiser saber quando a loja publicar peça nova. A lista só guarda o endereço.</p>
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
            className="min-h-11 flex-1 border border-sand bg-cream px-3"
          />
          <button type="submit" className="btn-cta" disabled={estado === 'enviando'}>
            {estado === 'enviando' ? 'Guardando…' : 'Quero receber'}
          </button>
        </form>
        {mensagem && <p className="md:col-start-2" role="status">{mensagem}</p>}
      </div>
    </section>
  );
}
