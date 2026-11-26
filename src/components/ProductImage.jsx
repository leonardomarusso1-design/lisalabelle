import { colorHex } from '../lib/colors';
import { getPhotos } from '../lib/format';

// Silhuetas simples só para o placeholder (viewBox 200x250).
const SHAPES = {
  tee: ['M72 36 Q100 52 128 36 L172 62 L154 100 L138 90 L138 206 L62 206 L62 90 L46 100 L28 62 Z'],
  crop: ['M74 70 Q100 86 126 70 L160 90 L148 114 L134 108 L134 156 L66 156 L66 108 L52 114 L40 90 Z'],
  shorts: ['M54 70 H146 L156 172 H108 L100 120 L92 172 H44 Z'],
  dress: ['M80 36 Q100 56 120 36 L130 96 L162 218 H38 L70 96 Z'],
  set: [
    'M76 34 Q100 48 124 34 L152 50 L142 72 L132 68 L132 100 L68 100 L68 68 L58 72 L48 50 Z',
    'M66 112 H134 L146 224 H106 L100 150 L94 224 H54 Z',
  ],
};
const KIND = { SM: 'shorts', CM: 'tee', CF: 'tee', VE: 'dress', CJ: 'set', CR: 'crop' };
const TRANSFORM = ['', 'translate(200 0) scale(-1 1)', 'translate(-70 -40) scale(1.7)']; // frente, costas, detalhe

function Placeholder({ product, color, view }) {
  const shapes = SHAPES[KIND[product.sku.slice(0, 2)] || 'tee'];
  return (
    <svg viewBox="0 0 200 250" className="h-full w-full" role="img" aria-label={`${product.nome} (foto ilustrativa)`} preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="250" fill="#E8E2DC" />
      <g transform={TRANSFORM[view % 3]}>
        {shapes.map((d, i) => (
          <path key={i} d={d} fill={colorHex(color)} stroke="#1A1816" strokeOpacity=".28" strokeWidth="1.5" strokeLinejoin="round" style={{ transition: 'fill 300ms' }} />
        ))}
      </g>
    </svg>
  );
}

/** Foto real quando houver (`fotos` em produtos.json); senão placeholder consistente por produto/cor. */
export default function ProductImage({ product, color, view = 0, className = '', priority = false }) {
  const cor = color || product.cores[0];
  const photos = getPhotos(product, cor);
  return (
    <div className={`h-full w-full ${className}`}>
      {photos ? (
        <img
          src={photos[view % photos.length]}
          alt={`${product.nome} — ${cor}`}
          className="h-full w-full object-cover object-[50%_20%]"
          loading={priority ? 'eager' : 'lazy'}
        />
      ) : (
        <Placeholder product={product} color={cor} view={view} />
      )}
    </div>
  );
}
