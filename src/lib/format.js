export const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function moneyFromCents(cents) {
  return (Math.trunc(Number(cents) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export const catSlug = (categoria) => categoria.toLowerCase();

/**
 * Estoque de uma variação (cor + tamanho).
 * produtos.json pode trazer, opcionalmente, o campo `estoque`:
 *   - número                      -> mesmo estoque para todas as variações
 *   - { "Preto": { "M": 3 } }     -> por cor e tamanho
 *   - { "Preto": 5 }              -> por cor
 * Qualquer variação não listada (ou produto sem `estoque`) é tratada como disponível (Infinity).
 */
export function getStock(product, cor, tam) {
  const e = product.estoque;
  if (e == null) return Infinity;
  if (typeof e === 'number') return e;
  const byColor = e[cor];
  if (byColor == null) return 0;
  if (typeof byColor === 'number') return byColor;
  const v = byColor[tam];
  return v == null ? 0 : v;
}

export function productStock(product) {
  if (Array.isArray(product?.variantes)) {
    return product.variantes.reduce((sum, variant) => sum + (Number(variant.estoque) || 0), 0);
  }
  let total = 0;
  for (const c of product.cores || []) for (const t of product.tamanhos || []) total += getStock(product, c, t);
  return total;
}

export const isLow = (n) => Number.isFinite(n) && n > 0 && n < 10;

/** Fotos reais (opcional): `fotos: [urls]` ou `fotos: { "Preto": [urls] }`. Com fallback gracioso para não deixar a peça sem foto. */
export function getPhotos(product, cor) {
  const f = product?.fotos;
  if (!f) return null;
  if (Array.isArray(f)) return f.length ? f : null;
  if (cor && f[cor] && f[cor].length) return f[cor];
  return null;
}

export const price = (p) => p.preco_promocional ?? p.preco;
