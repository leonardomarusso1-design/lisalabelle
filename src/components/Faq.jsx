import { FAQ } from '../config';

export default function Faq({ itens = FAQ, className = '' }) {
  if (!itens?.length) return null;
  return (
    <section className={className} aria-labelledby="faq-titulo">
      <h2 id="faq-titulo" className="text-2xl md:text-3xl">Perguntas frequentes</h2>
      <div className="mt-5 divide-y divide-sand border-y border-sand">
        {itens.map((item) => (
          <details key={item.pergunta} className="group py-1">
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 font-semibold transition-colors hover:text-cta">
              {item.pergunta}
              <span aria-hidden="true" className="text-xl text-cta transition-transform duration-300 group-open:rotate-45">+</span>
            </summary>
            <p className="pb-5 text-ink/80">{item.resposta}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
