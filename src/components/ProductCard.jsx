import { Link } from 'react-router-dom';
import ProductImage from './ProductImage';
import Reveal from './Reveal';
import { money, productStock } from '../lib/format';

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[4/5] animate-shimmer" />
      <div className="skeleton mt-3 h-5 w-3/4 animate-shimmer" />
      <div className="skeleton mt-2 h-5 w-1/3 animate-shimmer" />
    </div>
  );
}

export default function ProductCard({ product, index = 0 }) {
  const out = productStock(product) === 0;
  const promo = product.preco_promocional;
  return (
    <Reveal delay={(index % 4) * 60}>
      <Link to={`/produto/${product.sku}`} className="group block">
        <div className="relative aspect-[4/5] overflow-hidden bg-sand transition-shadow duration-300 group-hover:shadow-lg">
          <div className={`h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.04] ${out ? 'opacity-60' : ''}`}>
            <ProductImage product={product} />
          </div>
          {out && <span className="absolute left-2 top-2 bg-ink px-3 py-1 font-semibold text-cream">Esgotado</span>}
          <span className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-1 bg-cream py-2 text-center font-semibold opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
            Ver peça
          </span>
        </div>
        <h3 className="mt-3 font-sans text-base font-semibold leading-snug line-clamp-2">{product.nome}</h3>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="font-semibold">{money(promo ?? product.preco)}</span>
          {promo != null && <span className="text-ink/60 line-through">{money(product.preco)}</span>}
        </p>
      </Link>
    </Reveal>
  );
}
