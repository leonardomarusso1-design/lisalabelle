/** Faixa contínua da direita para a esquerda. O segundo conjunto é só visual (aria-hidden). */
export default function Marquee({ items, className = '' }) {
  if (!items?.length) return null;
  const texto = items.join(' · ');
  return (
    <div className={`marquee ${className}`} role="region" aria-label={texto}>
      <div className="marquee-track" aria-hidden="true">
        {[0, 1].map((copy) => (
          <div className="marquee-group" key={copy}>
            {items.map((item) => (
              <span className="marquee-item" key={`${copy}-${item}`}>
                <span className="marquee-star">✦</span>{item}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
