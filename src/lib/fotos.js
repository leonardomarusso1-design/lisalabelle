export const FOTO_LARGURA = {
  "/fotos/camisolas/curta-rosa-p-1.webp": 800,
  "/fotos/camisolas/curta-rosa-p-2.webp": 1066,
  "/fotos/camisolas/curta-verde-agua-p-1.webp": 1066,
  "/fotos/camisolas/curta-verde-agua-p-2.webp": 800,
  "/fotos/camisolas/curta-preta-m-1.webp": 800,
  "/fotos/camisolas/curta-preta-m-2.webp": 800,
  "/fotos/camisolas/curta-vermelha-m-1.webp": 1066,
  "/fotos/camisolas/curta-vermelha-m-2.webp": 800,
  "/fotos/camisolas/curta-vinho-m-1.webp": 800,
  "/fotos/camisolas/curta-vinho-m-2.webp": 1066,
  "/fotos/camisolas/longa-vermelha-m-1.webp": 800,
  "/fotos/camisolas/longa-vermelha-m-2.webp": 800,
  "/fotos/camisolas/curta-vermelha-g-1.webp": 1196,
  "/fotos/camisolas/longa-verde-agua-g-1.webp": 1196,
  "/fotos/camisolas/curta-preta-g-1.webp": 1196,
  "/fotos/camisolas/longa-roxa-g-1.webp": 1196,
  "/fotos/camisolas/longa-salmao-gg-1.webp": 1196,
  "/fotos/camisolas/curta-rosa-gg-1.webp": 1196,
  "/fotos/camisolas/curta-rose-gg-1.webp": 1196,
  "/fotos/camisolas/curta-azul-gg-1.webp": 1196
};

export function fotoProps(url) {
  if (!url || typeof url !== 'string') return { src: url || '' };
  const largura = FOTO_LARGURA[url];
  if (!largura) return { src: url };
  const pequena = url.replace(/\.webp$/, '-640.webp');
  return {
    src: url,
    srcSet: `${pequena} 640w, ${url} ${largura}w`,
    sizes: '(max-width: 767px) 92vw, 480px',
  };
}
