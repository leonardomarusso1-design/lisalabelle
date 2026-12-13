import { createContext, useContext, useEffect, useState } from 'react';
import { INSTAGRAM_URL, STORE_NAME } from '../config';

const EMPTY = {
  nome: STORE_NAME,
  instagram: INSTAGRAM_URL,
  whatsapp: '',
  cnpj: '',
  razaoSocial: '',
  endereco: '',
  email: '',
  prazoEnvio: '',
  freteCentavos: null,
  freteGratisAPartirCentavos: null,
  mercadoLivreUrl: '',
  pagamentoConfigurado: false,
  siteUrl: '',
};

const Ctx = createContext(EMPTY);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [store, setStore] = useState(EMPTY);

  useEffect(() => {
    let alive = true;
    fetch('/api/loja')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (alive && data) setStore({ ...EMPTY, ...data }); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
