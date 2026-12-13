import { Link } from 'react-router-dom';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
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

      <section className="container-x py-10 md:py-16">
        {status === 'offline' && (
          <div className="mx-auto max-w-xl text-center">
            <h1 className="font-serif text-4xl md:text-5xl">Lisa La Belle</h1>
            <p className="mt-4 text-lg text-muted">O catálogo fica no banco da loja e ainda não está conectado neste ambiente.</p>
          </div>
        )}
        {status === 'error' && <p className="text-center">Não foi possível carregar as peças. Atualize a página em instantes.</p>}
        {status === 'loading' && <div className="skeleton mx-auto aspect-[4/5] max-w-md animate-shimmer" />}
        {status === 'ready' && !destaque && (
          <div className="mx-auto max-w-xl text-center">
            <h1 className="font-serif text-4xl md:text-5xl">Nenhuma peça à venda agora</h1>
            <p className="mt-4 text-muted">Quando a loja publicar um produto, ele aparece aqui.</p>
          </div>
        )}
        {destaque && (
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="grid gap-3 md:h-[640px] md:grid-cols-3">
              <div className="aspect-[4/5] overflow-hidden bg-sand md:col-span-2 md:aspect-auto md:h-full">
                {fotos[0]
                  ? <img src={fotos[0].url} alt={fotos[0].alt || destaque.nome} className="h-full w-full object-cover" fetchPriority="high" decoding="async" />
                  : <div className="flex h-full items-center justify-center font-semibold">Foto em breve</div>}
              </div>
              {fotos.length > 1 && (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-1 md:grid-rows-2">
                  {fotos.slice(1, 3).map((foto) => (
                    <div key={foto.url} className="aspect-[4/5] overflow-hidden bg-sand md:aspect-auto md:h-full">
                      <img src={foto.url} alt={foto.alt || ''} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="max-w-xl">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cta">{destaque.categoria || 'Lisa La Belle'}</p>
              <h1 className="mt-3 font-serif text-4xl md:text-5xl">{tituloHero(destaque)}</h1>
              <p className="mt-4 text-lg text-muted">{textoHero(destaque)}</p>
              <p className="mt-6 font-serif text-3xl">{moneyFromCents(destaque.precoCentavos)}</p>
              <p className="mt-2 text-muted">Parcele no cartão no checkout da InfinitePay.</p>
              <div className="mt-8">
                <Link to={`/produto/${destaque.slug}`} className="btn-cta min-h-14 px-10 text-lg">
                  Comprar agora <ArrowIcon width={18} height={18} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      <TrustBar />

      {categorias.length > 0 && (
        <section className="container-x py-14 md:py-20" aria-labelledby="categorias-titulo">
          <h2 id="categorias-titulo" className="font-serif text-3xl">Categorias</h2>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
            {categorias.map((cat) => (
              <Link key={cat.slug} to={`/categoria/${cat.slug}`} className="group block">
                <div className="aspect-[4/5] overflow-hidden bg-sand">
                  {cat.imagem
                    ? <img src={cat.imagem} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" decoding="async" />
                    : <div className="flex h-full items-center justify-center font-semibold">Foto em breve</div>}
                </div>
                <p className="mt-3 font-serif text-2xl">{cat.nome}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container-x pb-14 md:pb-20" aria-labelledby="destaques-titulo">
        <h2 id="destaques-titulo" className="font-serif text-3xl">À venda</h2>
        {status === 'loading' && (
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        )}
        {status === 'ready' && products.length > 0 && (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, index) => <ProductCard key={product.slug} product={product} index={index} />)}
          </div>
        )}
      </section>

      <div className="container-x py-6 md:py-10">
        <Faq />
      </div>
    </>
  );
}
