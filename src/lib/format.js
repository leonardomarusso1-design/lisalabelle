export const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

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
  if (byColor == null) return Infinity;
  if (typeof byColor === 'number') return byColor;
  const v = byColor[tam];
  return v == null ? Infinity : v;
}

export function productStock(product) {
  let total = 0;
  for (const c of product.cores) for (const t of product.tamanhos) total += getStock(product, c, t);
  return total;
}

export const isLow = (n) => Number.isFinite(n) && n > 0 && n < 10;

/** Fotos reais (opcional): `fotos: [urls]` ou `fotos: { "Preto": [urls] }`. Com fallback gracioso para não deixar a peça sem foto. */
export function getPhotos(product, cor) {
  const f = product?.fotos;
  if (!f) return null;
  if (Array.isArray(f)) return f.length ? f : null;
  if (cor && f[cor] && f[cor].length) return f[cor];
  // Fallback inteligente: se a cor clicada não tiver foto dedicada, exibe a foto principal da peça
  const firstAvailable = Object.values(f).find((list) => Array.isArray(list) && list.length > 0);
  return firstAvailable || null;
}

export const price = (p) => p.preco_promocional ?? p.preco;
