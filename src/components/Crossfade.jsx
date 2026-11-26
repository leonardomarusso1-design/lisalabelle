import { useEffect, useState } from 'react';

/** Troca de conteúdo com crossfade: o antigo some enquanto o novo aparece (300ms). */
export default function Crossfade({ id, children }) {
  const [stack, setStack] = useState([{ id, node: children }]);

  useEffect(() => {
    setStack((s) => (s[s.length - 1].id === id ? s : [s[s.length - 1], { id, node: children }]));
    const t = setTimeout(() => setStack((s) => s.slice(-1)), 320);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <div className="relative h-full w-full">
      {stack.map((l, i) => (
        <div
          key={l.id}
          className={`absolute inset-0 ${stack.length > 1 ? (i === stack.length - 1 ? 'animate-fade-in' : 'animate-fade-out') : ''}`}
        >
          {l.node}
        </div>
      ))}
    </div>
  );
}
