import { useEffect, useRef, useState } from 'react';

/** Fade + slide ao entrar na viewport. Dispara uma única vez por elemento. */
export default function Reveal({ children, delay = 0, className = '', as: Tag = 'div', ...props }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setShown(true);
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    );
    io.observe(el);
    // Fallback: garante que o conteúdo apareça mesmo se o IntersectionObserver não disparar.
    const fallback = setTimeout(() => setShown(true), 1200);
    return () => { clearTimeout(fallback); io.disconnect(); };
  }, []);

  return (
    <Tag ref={ref} {...props} className={`reveal ${shown ? 'in' : ''} ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </Tag>
  );
}
