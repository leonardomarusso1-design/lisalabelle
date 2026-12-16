import { photosFor } from '../lib/variants';
import { fotoProps } from '../lib/fotos';

function Placeholder({ nome, cor }) {
  const label = cor ? `Sem foto publicada de ${nome}, cor ${cor}` : `Sem foto publicada de ${nome}`;
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-sand px-4 text-center" role="img" aria-label={label}>
      <span className="font-semibold text-ink/80">Sem foto publicada</span>
      {cor ? <span className="text-sm text-muted">{cor}</span> : null}
    </div>
  );
}

export default function ProductImage({ product, color, view = 0, priority = false }) {
  const selecionado = color ? { Cor: color } : {};
  const photos = photosFor(product?.imagens, selecionado);
  const photo = photos[view] || photos[0];
  if (!photo) return <Placeholder nome={product?.nome || 'Produto'} cor={color} />;
  return (
    <img
      {...fotoProps(photo.url)}
      alt={photo.alt || `${product.nome}${color ? `, cor ${color}` : ''}`}
      className="h-full w-full bg-sand object-cover object-center"
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
    />
  );
}
