import { Link } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Reveal from '../components/Reveal';
import Seo from '../components/Seo';
import Marquee from '../components/Marquee';
import TrustBar from '../components/TrustBar';
import Faq from '../components/Faq';
import {
  ArrowIcon, HeartIcon, LockIcon, RefreshIcon, StarIcon, TruckIcon,
} from '../components/Icons';
import { useProducts } from '../context/ProductsContext';
import { catSlug, money } from '../lib/format';
import { BANNER, CATEGORY_LOOK, FEATURED_SKUS, HERO_COLOR, HERO_SKU, KIT, KIT_PRONTO, MARQUEE_ITEMS, SITE_URL } from '../config';

const VANTAGENS = [
  { Icon: HeartIcon, titulo: 'Escolha certa', texto: 'Peças versáteis para vários momentos.' },
  { Icon: RefreshIcon, titulo: 'Tamanhos P a GG', texto: 'Opções para diferentes corpos.' },
  { Icon: TruckIcon, titulo: 'Envio para todo o Brasil', texto: 'Receba sem sair de casa.' },
  { Icon: LockIcon, titulo: 'Compra tranquila', texto: 'Sacola salva neste aparelho.' },
];

export default function Home() {
  const { products, bySku, status, categorias } = useProducts();
  const hero = bySku[HERO_SKU] || products[0];
  const featured = FEATURED_SKUS.map((s) => bySku[s]).filter(Boolean);
  const showcase = (featured.length ? featured : products).slice(0, 12);
  const de = money(KIT.qtd * (bySku[KIT.sku]?.preco ?? 0));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Lisa La Belle',
    description: 'Vestuário feminino e masculino: conjuntos, shorts, camisetas e peças versáteis para o dia a dia.',
    inLanguage: 'pt-BR',
    ...(SITE_URL ? { url: SITE_URL } : {}),
  };

  return (
    <>
      <Seo
        image={BANNER.src}
        jsonLd={jsonLd}
        description="Conjuntos, shorts, camisetas e vestidos para o dia a dia. Black Friday: kit com 3 shorts por R$ 67,90. Tamanhos P a GG."
      />

      {/* BANNER — arte oficial da loja com proporção real e sem cortes */}
      <section aria-label="Oferta Black Friday" className="bg-[#121110]">
        <div className="mx-auto max-w-4xl px-4 py-3 md:py-5">
          <Link to="/kits" className="group relative block w-full overflow-hidden rounded-md bg-black shadow-xl ring-1 ring-white/10">
            <img
              src={BANNER.src}
              alt={BANNER.alt}
              width="1920"
              height="1080"
              className="block h-auto w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.01]"
              fetchpriority="high"
            />
            <span className="absolute bottom-4 right-4 hidden items-center gap-2 bg-cream/95 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink shadow-lg transition-transform duration-300 group-hover:-translate-y-0.5 md:inline-flex">
              Ver oferta do Kit <ArrowIcon width={16} height={16} />
            </span>
          </Link>
        </div>
        <div className="border-t border-cream/10 bg-black/30 py-3 text-cream">
          <div className="mx-auto max-w-4xl px-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm md:text-base">
              🔥 Oferta Especial: Kit com 3 shorts tactel por <strong className="text-[#F0C079] font-bold">{money(KIT.preco)}</strong>
              <span className="ml-2 text-xs text-cream/60 line-through md:text-sm">de {de}</span>
              <span className="ml-2 inline-block rounded bg-cta/80 px-2 py-0.5 text-xs font-semibold text-cream">29% OFF</span>
            </p>
            <div className="flex items-center gap-2.5">
              <Link to="/kits" className="btn-cta w-full text-xs py-2 px-4 sm:w-auto">Aproveitar oferta <ArrowIcon width={16} height={16} /></Link>
              <Link to="/kits/montar" className="btn-ghost hidden border-cream/40 text-cream text-xs py-2 px-3.5 hover:bg-cream hover:text-ink md:inline-flex">Montar meu kit</Link>
            </div>
          </div>
        </div>
      </section>

      <Marquee items={MARQUEE_ITEMS} className="border-y border-cream/10 bg-cta py-2 font-semibold text-cream" />

      {/* HERO */}
      <section className="container-x pt-8 md:pt-12">
        <div className="grid-12 items-center gap-y-8 pb-4 md:pb-8">
          <div className="order-2 col-span-12 lg:order-1 lg:col-span-6">
            <div className="hero-fade max-w-xl">
              <span className="inline-block rounded-full bg-cta/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-cta">Coleção Lisa La Belle</span>
              <h1 className="mt-4 text-3xl font-serif md:text-4xl lg:text-5xl">Roupa que veste bem e acompanha seu dia inteiro.</h1>
              <p className="mt-4 text-lg leading-relaxed text-ink/80">Conjuntos, básicos, croppeds e camisetas em tecidos premium: Viscolycra, Ribana, Helanca e Tactel nos tamanhos P ao GG.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link to="/produtos" className="btn-cta">Ver coleção completa <ArrowIcon width={20} height={20} /></Link>
                <Link to="/kits" className="btn-ghost">Ver kits com desconto</Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-sand pt-4 text-sm text-ink/75">
                <span className="flex items-center gap-1.5"><span className="font-bold text-cta">✓</span> Pronta entrega</span>
                <span className="flex items-center gap-1.5"><span className="font-bold text-cta">✓</span> Envio para todo o Brasil</span>
                <span className="flex items-center gap-1.5"><span className="font-bold text-cta">✓</span> 1ª troca grátis em até 7 dias</span>
              </div>
            </div>
          </div>
          <div className="order-1 col-span-12 lg:order-2 lg:col-span-6">
            <div className="group relative mx-auto aspect-[4/5] w-full max-w-[480px] overflow-hidden rounded-sm bg-sand shadow-md">
              {hero ? <div className="h-full w-full hover-zoom"><ProductImage product={hero} color={HERO_COLOR} priority /></div> : <div className="skeleton h-full w-full animate-shimmer" />}
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded bg-cream/95 px-3.5 py-2 font-semibold text-ink shadow-md">
                <StarIcon width={16} height={16} className="text-cta" />
                {hero?.nome || 'Peça em destaque'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* VANTAGENS */}
      <section className="container-x py-8 md:py-10">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {VANTAGENS.map(({ Icon, titulo, texto }, i) => (
            <Reveal key={titulo} delay={i * 60}>
              <div className="group h-full border border-sand bg-white/60 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-cta hover:shadow-md md:p-5">
                <Icon width={26} height={26} className="text-cta transition-transform duration-300 group-hover:scale-110" />
                <p className="mt-3 font-semibold">{titulo}</p>
                <p className="text-ink/75">{texto}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CATEGORIAS */}
      <section className="container-x py-8 md:py-12">
        <Reveal>
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <h2 className="section-title">Compre por categoria</h2>
            <p className="mt-2 text-ink/70">Encontre o caimento perfeito para você em nossas linhas exclusivas.</p>
          </div>
        </Reveal>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(status === 'ready' ? categorias : ['Feminino', 'Masculino']).map((cat, i) => {
            const items = products.filter((p) => p.categoria === cat);
            const look = CATEGORY_LOOK[cat];
            const rep = (look && bySku[look.sku]) || items[0];
            const cor = look?.cor || rep?.cores[Math.min(2, (rep?.cores.length || 1) - 1)];
            return (
              <Reveal key={cat} delay={i * 80}>
                <Link to={`/categoria/${catSlug(cat)}`} className="group relative block aspect-[4/3] overflow-hidden rounded-sm bg-sand shadow-sm transition-shadow hover:shadow-md">
                  <div className="h-full w-full hover-zoom">
                    {rep ? <ProductImage product={rep} color={cor} /> : <div className="skeleton h-full w-full animate-shimmer" />}
                  </div>
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink/85 via-ink/30 to-transparent p-6 text-cream">
                    <p className="font-serif text-2xl font-bold">{cat}</p>
                    <p className="mt-1 text-sm text-cream/80">{items.length} modelos disponíveis · P a GG</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#F0C079] group-hover:underline">
                      Explorar categoria →
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
          {/* Card 3: Kits Promocionais */}
          <Reveal delay={160}>
            <Link to="/kits" className="group relative block aspect-[4/3] overflow-hidden rounded-sm bg-sand shadow-sm transition-shadow hover:shadow-md">
              <div className="h-full w-full hover-zoom">
                <img src={KIT_PRONTO.imagem} alt="Kits Promocionais" className="h-full w-full object-cover" />
              </div>
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink/85 via-ink/30 to-transparent p-6 text-cream">
                <span className="mb-1 inline-block w-fit rounded bg-cta px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-cream">Econômico</span>
                <p className="font-serif text-2xl font-bold">Kits & Combos</p>
                <p className="mt-1 text-sm text-cream/80">3 Shorts por {money(KIT.preco)} · 29% OFF</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#F0C079] group-hover:underline">
                  Montar ou escolher kit →
                </span>
              </div>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* VITRINE */}
      <section className="container-x py-6 md:py-10">
        <div className="flex items-end justify-between gap-4">
          <Reveal><h2 className="section-title">Em destaque</h2></Reveal>
          <Link to="/produtos" className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-cta transition-colors hover:text-ink">Ver todas <ArrowIcon width={18} height={18} /></Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 md:gap-x-5">
          {status === 'ready'
            ? showcase.map((p, i) => <ProductCard key={p.sku} product={p} index={i} />)
            : Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </section>

      {/* OFERTA EM DESTAQUE */}
      <section className="container-x py-8 md:py-12">
        <Reveal>
          <div className="grid gap-6 bg-ink p-6 text-cream md:grid-cols-[1.2fr_1fr] md:items-center md:p-10">
            <div>
              <p className="font-semibold uppercase tracking-widest text-[#F0C079]">Black Friday</p>
              <h2 className="mt-2 text-2xl md:text-3xl">3 shorts, um preço que vale a pena.</h2>
              <p className="mt-3 max-w-xl text-cream/80">Escolha o kit pronto verde, preto e cinza ou monte o seu com as cores que você mais gosta.</p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Link to="/kits" className="btn-cta">Ver kit pronto <ArrowIcon width={20} height={20} /></Link>
                <Link to="/kits/montar" className="btn-ghost border-cream text-cream hover:bg-cream hover:text-ink">Montar meu kit</Link>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['Verde Bandeira', 'Preto', 'Chumbo'].map((cor, i) => (
                <div key={cor} className="aspect-[3/4] overflow-hidden bg-white/5">
                  {bySku[KIT.sku] ? <ProductImage product={bySku[KIT.sku]} color={cor} view={i === 1 ? 1 : 0} /> : null}
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <TrustBar />

      <div className="container-x py-10 md:py-14">
        <Faq />
      </div>
    </>
  );
}
