import { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react';

const KEY = 'lisa-la-belle:sacola:v2';
const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

const clamp = (qty, max) => (max == null ? qty : Math.min(qty, max));

function reducer(state, a) {
  switch (a.type) {
    case 'add': {
      // Kit é um item só: quantidade travada em 1 por kit.
      const item = a.item.kit ? { ...a.item, qty: 1, max: 1 } : a.item;
      const i = state.findIndex((x) => x.key === item.key);
      if (i < 0) return [...state, { ...item, qty: clamp(item.qty, item.max) }];
      return state.map((x, j) => (j === i ? { ...x, qty: clamp(x.qty + item.qty, x.max) } : x));
    }
    case 'qty':
      return state.map((x) => (x.key === a.key ? { ...x, qty: Math.max(1, clamp(a.qty, x.max)) } : x));
    case 'remove':
      return state.filter((x) => x.key !== a.key);
    case 'clear':
      return [];
    default:
      return state;
  }
}

function load() {
  try {
    const items = JSON.parse(localStorage.getItem(KEY)) || [];
    return items.map((item) => (item.kit ? { ...item, qty: 1, max: 1 } : item));
  } catch { return []; }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, [], load);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0); // muda a cada "adicionar" para disparar o bounce da sacola

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage cheio/bloqueado */ }
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      open,
      setOpen,
      bump,
      count: items.reduce((n, x) => n + x.qty, 0),
      subtotal: items.reduce((s, x) => s + x.qty * x.preco, 0),
      add: (item) => { dispatch({ type: 'add', item }); setBump((b) => b + 1); },
      setQty: (key, qty) => dispatch({ type: 'qty', key, qty }),
      remove: (key) => dispatch({ type: 'remove', key }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [items, open, bump],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
