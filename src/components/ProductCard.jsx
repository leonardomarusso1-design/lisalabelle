import { useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from './Reveal';
import { colorHex } from '../lib/colors';
import { moneyFromCents } from '../lib/format';
import { photosFor, totalStock } from '../lib/variants';

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[3/4] w-full animate-shimmer bg-sand" />
      <div className="skeleton mt-3 h-5 w-3/4 animate-shimmer" />
      <div className="skeleton mt-2 h-5 w-1/3 animate-shimmer" />
    </div>
  );
}

export default function ProductCard({ product, index = 0 }) {
  const cores = product.valores?.Cor || [];
  const [cor, setCor] = useState('');
  const fotos = photosFor(product.imagens, cor ? { Cor: cor } : {});
  const capa = fotos[0];
  const segunda = fotos[1];
  const esgotado = totalStock(product) === 0;

  return (
    <Reveal delay={(index % 4) * 60}>
      <article className="group">
        <Link to={`/produto/${product.slug}`} className="block">
          <div className="relative aspect-[3/4] w-full bg-sand">
            {capa && (
              <img
                src={capa.url}
                alt={capa.alt || product.nome}
                className={`h-full w-full object-contain object-center transition-opacity duration-300 ${segunda ? 'group-hover:opacity-0' : ''} ${esgotado ? 'opacity-60' : ''}`}
                loading={index < 2 ? 'eager' : 'lazy'}
                decoding="async"
              />
            )}
            {segunda && (
              <img
                src={segunda.url}
                alt=""
                className="absolute inset-0 h-full w-full object-contain object-center opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                loading="lazy"
                decoding="async"
              />
            )}
            {!capa && <span className="flex h-full items-center justify-center px-3 text-center text-sm font-semibold">Foto em breve</span>}
            {esgotado && <span className="absolute left-2 top-2 bg-ink px-3 py-1 text-sm font-semibold text-cream">Esgotado</span>}
          </div>
          {product.categoria && <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">{product.categoria}</p>}
          <h3 className="mt-1 font-semibold leading-snug line-clamp-2">{product.nome}</h3>
          <p className="mt-1 font-semibold">{moneyFromCents(product.precoCentavos)}</p>
          <p className="mt-1 text-sm text-muted">Parcele no cartão no checkout da InfinitePay.</p>
        </Link>
        {cores.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Cores">
            {cores.map((nome) => {
              const ativo = cor === nome;
              return (
                <button
                  key={nome}
                  type="button"
                  aria-pressed={ativo}
                  aria-label={nome}
                  title={nome}
                  onClick={() => setCor(ativo ? '' : nome)}
                  className={`h-11 w-11 rounded-full border border-ink/30 ${ativo ? 'ring-2 ring-cta ring-offset-2' : ''}`}
                  style={{ backgroundColor: colorHex(nome, product.coresHex) }}
                />
              );
            })}
          </div>
        )}
      </article>
    </Reveal>
  );
}
