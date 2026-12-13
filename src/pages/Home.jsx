import { Link } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Seo from '../components/Seo';
import Faq from '../components/Faq';
import TrustBar from '../components/TrustBar';
import { ArrowIcon, LockIcon } from '../components/Icons';
import { useProducts } from '../context/ProductsContext';
import { STORE_DESCRIPTION, STORE_NAME } from '../config';
import { moneyFromCents } from '../lib/format';

export default function Home() {
  const { products, status } = useProducts();
  const destaque = products[0];
  const resto = products.slice(1);

  return (
    <>
      <Seo
        title="Short tactel masculino"
        description={STORE_DESCRIPTION}
        image="/fotos/short/preto.webp"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'OnlineStore',
          name: STORE_NAME,
          description: STORE_DESCRIPTION,
          inLanguage: 'pt-BR',
        }}
      />

      <section className="container-x py-8 md:py-14">
        {status === 'offline' && (
          <div className="mx-auto max-w-xl text-center">
            <h1 className="font-serif text-3xl md:text-5xl">Lisa La Belle</h1>
            <p className="mt-4 text-lg text-ink/80">O catálogo fica no banco da loja e ainda não está conectado neste ambiente.</p>
          </div>
        )}
        {status === 'error' && <p className="text-center">Não foi possível carregar as peças. Atualize a página em instantes.</p>}
        {status === 'loading' && <div className="skeleton mx-auto aspect-[4/5] max-w-md animate-shimmer" />}
        {status === 'ready' && !destaque && (
          <div className="mx-auto max-w-xl text-center">
            <h1 className="font-serif text-3xl md:text-5xl">Nenhuma peça à venda agora</h1>
            <p className="mt-4 text-ink/80">Quando a loja publicar um produto, ele aparece aqui.</p>
          </div>
        )}
        {destaque && (
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div className="mx-auto aspect-[4/5] w-full max-w-md overflow-hidden bg-sand shadow-md">
              <ProductImage product={destaque} priority />
            </div>
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-widest text-cta">{destaque.categoria || 'Lisa La Belle'}</p>
              <h1 className="mt-3 font-serif text-3xl md:text-5xl">{destaque.nome}</h1>
              <p className="mt-4 font-serif text-3xl">{moneyFromCents(destaque.precoCentavos)}</p>
              <p className="mt-4 text-lg leading-relaxed text-ink/80">Bermuda em tactel, com bolso. Escolha a cor e o tamanho que estão em estoque.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link to={`/produto/${destaque.slug}`} className="btn-cta">Comprar <ArrowIcon width={18} height={18} /></Link>
                <Link to="/frete" className="btn-ghost">Frete e prazo</Link>
              </div>
              <p className="mt-6 flex items-center gap-2 text-sm text-ink/75">
                <LockIcon width={16} height={16} className="text-cta" /> Pagamento seguro pela InfinitePay
              </p>
            </div>
          </div>
        )}
      </section>

      {resto.length > 0 && (
        <section className="container-x pb-8">
          <h2 className="text-2xl">Também à venda</h2>
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {resto.map((product, index) => <ProductCard key={product.slug} product={product} index={index} />)}
          </div>
        </section>
      )}
      {status === 'loading' && (
        <div className="container-x grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      )}

      <TrustBar />
      <div className="container-x py-10 md:py-14">
        <Faq />
      </div>
    </>
  );
}
