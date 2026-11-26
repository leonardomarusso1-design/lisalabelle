import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const Ctx = createContext(null);
export const useProducts = () => useContext(Ctx);

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let alive = true;
    fetch(`${import.meta.env.BASE_URL}produtos.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((data) => alive && (setProducts(data), setStatus('ready')))
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, []);

  const value = useMemo(
    () => ({
      products,
      status,
      bySku: Object.fromEntries(products.map((p) => [p.sku, p])),
      categorias: [...new Set(products.map((p) => p.categoria))],
    }),
    [products, status],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
