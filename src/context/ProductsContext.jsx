import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const Ctx = createContext(null);
export const useProducts = () => useContext(Ctx);

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let alive = true;
    fetch('/api/produtos')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!alive) return;
        if (res.status === 503) {
          setStatus('offline');
          return;
        }
        if (!res.ok) {
          setStatus('error');
          return;
        }
        setProducts(Array.isArray(data) ? data.map(decorate) : []);
        setStatus('ready');
      })
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, []);

  const value = useMemo(
    () => ({
      products,
      status,
      bySku: Object.fromEntries(products.map((p) => [p.slug, p])),
      categorias: collectCategories(products),
    }),
    [products, status],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function collectCategories(products) {
  const list = [];
  for (const product of products) {
    if (!product.categoria || !product.categoriaSlug) continue;
    let cat = list.find((item) => item.slug === product.categoriaSlug);
    if (!cat) {
      cat = { nome: product.categoria, slug: product.categoriaSlug, imagem: '' };
      list.push(cat);
    }
    if (!cat.imagem) {
      const foto = (product.imagens || []).find((img) => img.url);
      if (foto) cat.imagem = foto.url;
    }
  }
  return list;
}

function decorate(product) {
  const valores = product.opcoes.flatMap((opcao) => product.valores?.[opcao] || []);
  return {
    ...product,
    sku: product.slug,
    preco: product.precoCentavos / 100,
    cores: valores,
  };
}
