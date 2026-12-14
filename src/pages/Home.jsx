import { Link } from 'react-router-dom';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Reveal from '../components/Reveal';
import Seo from '../components/Seo';
import Faq from '../components/Faq';
import TrustBar from '../components/TrustBar';
import { ArrowIcon } from '../components/Icons';
import { useProducts } from '../context/ProductsContext';
import { STORE_DESCRIPTION, STORE_NAME } from '../config';
import { moneyFromCents } from '../lib/format';

function tituloHero(product) {
  if (/short/i.test(`${product.categoria} ${product.nome}`)) return 'Short tactel masculino';
  return product.nome;
}

function textoHero(product) {
  const linha = String(product.descricao || '').split('\n').map((parte) => parte.trim()).find(Boolean);
  return linha || 'Escolha a cor e o tamanho que estão em estoque.';
}

export default function Home() {
  const { products, status, categorias } = useProducts();
  const destaque = products[0];
  const fotos = destaque?.imagens || [];

  return (
    <>
      <Seo
        title="Short tactel masculino"
        description={STORE_DESCRIPTION}
        image={fotos[0]?.url || '/fotos/short/preto.webp'}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'OnlineStore',
          name: STORE_NAME,
          description: STORE_DESCRIPTION,
          inLanguage: 'pt-BR',
        }}
      />

      <section className="container-x py-6 md:py-10">
        {status === 'offline' && (
          <div className="mx-auto max-w-xl text-center">
            <h1 className="font-serif text-4xl md:text-5xl">Lisa La Belle</h1>
            <p className="mt-4 text-lg text-muted">O catálogo fica no banco da loja e ainda não está conectado neste ambiente.</p>
          </div>
        )}
        {status === 'error' && <p className="text-center">Não foi possível carregar as peças. Atualize a página em instantes.</p>}
        {status === 'loading' && <div className="skeleton mx-auto aspect-[3/4] w-full max-w-[420px] animate-shimmer" />}
        {status === 'ready' && !destaque && (
          <div className="mx-auto max-w-xl text-center">
            <h1 className="font-serif text-4xl md:text-5xl">Nenhuma peça à venda agora</h1>
            <p className="mt-4 text-muted">Quando a loja publicar um produto, ele aparece aqui.</p>
          </div>
        )}
        {destaque && (
          <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-12">
            <div className="mx-auto aspect-[3/4] w-full max-h-[560px] max-w-[420px] bg-sand">
              {fotos[0]
                ? <img src={fotos[0].url} alt={fotos[0].alt || destaque.nome} className="h-full w-full object-contain object-center" fetchPriority="high" decoding="async" />
                : <div className="flex h-full items-center justify-center font-semibold">Foto em breve</div>}
            </div>
            <div className="hero-fade max-w-xl">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cta">{destaque.categoria || 'Lisa La Belle'}</p>
              <h1 className="mt-2 font-serif text-[1.75rem] leading-tight md:text-[2.15rem]">{tituloHero(destaque)}</h1>
              <p className="mt-3 text-muted">{textoHero(destaque)}</p>
              <p className="mt-4 font-serif text-[1.5rem]">{moneyFromCents(destaque.precoCentavos)}</p>
              <p className="mt-1 text-muted">Parcele no cartão no checkout da InfinitePay.</p>
              <div className="mt-5">
                <Link to={`/produto/${destaque.slug}`} className="btn-cta">
                  Comprar agora <ArrowIcon width={18} height={18} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      <TrustBar />

      {categorias.length > 0 && (
        <Reveal as="section" className="container-x py-8 md:py-10" >
          <h2 id="categorias-titulo" className="font-serif text-[1.35rem]">Categorias</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {categorias.map((cat) => (
              <Link key={cat.slug} to={`/categoria/${cat.slug}`} className="group flex max-h-24 items-center gap-3 rounded border border-sand bg-white pr-4">
                {cat.imagem
                  ? <img src={cat.imagem} alt="" className="aspect-[3/4] h-20 w-auto bg-sand object-contain object-center" loading="lazy" decoding="async" />
                  : <span className="flex aspect-[3/4] h-20 items-center justify-center bg-sand text-sm">Foto</span>}
                <span className="font-semibold">{cat.nome}</span>
              </Link>
            ))}
          </div>
        </Reveal>
      )}

      <Reveal as="section" className="container-x pb-10 md:pb-14">
        <h2 id="destaques-titulo" className="font-serif text-[1.35rem]">À venda</h2>
        {status === 'loading' && (
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        )}
        {status === 'ready' && products.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product, index) => <ProductCard key={product.slug} product={product} index={index} />)}
          </div>
        )}
      </Reveal>

      <div className="container-x py-6 md:py-10">
        <Faq />
      </div>
    </>
  );
}
