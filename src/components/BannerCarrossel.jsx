import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowIcon } from './Icons';
import { fotoProps } from '../lib/fotos';

// Banner do topo estilo Shopify: largura total, altura contida
// (~340px mobile / ~480px desktop), autoplay de 5s com pausa em
// hover/toque/foco, setas, bolinhas e swipe. Fotos estáticas reais de
// peças em estoque — aparece na hora, sem esperar a API.
const SLIDES = [
  {
    id: 'feminino',
    imagem: '/fotos/camisolas/curta-preta-m-1.webp',
    alt: 'Modelo veste camisola curta preta da Lisa La Belle.',
    posicao: 'object-[center_22%]',
    titulo: 'Feminino para o dia a dia',
    texto: 'Camisolas e peças confortáveis, com foto, tamanho e estoque reais.',
    cta: 'Ver feminino',
    to: '/categoria/feminino',
  },
  {
    id: 'kit',
    imagem: '/fotos/kits/kit-verde-preto-cinza.webp',
    alt: 'Kit com três shorts tactel masculino nas cores verde, preto e cinza.',
    posicao: 'object-center',
    titulo: 'Kit com 3 shorts tactel',
    texto: 'R$ 67,90 o kit. Você escolhe o tamanho e as cores vão variadas.',
    cta: 'Montar meu kit',
    to: '/produto/SM01#kit',
  },
  {
    id: 'camisolas',
    imagem: '/fotos/camisolas/longa-vermelha-m-1.webp',
    alt: 'Modelo veste camisola longa vermelha da Lisa La Belle.',
    posicao: 'object-[center_22%]',
    titulo: 'Camisolas curta e longa',
    texto: 'Peças leves para dormir e ficar em casa, sem complicação.',
    cta: 'Ver camisolas',
    to: '/categoria/camisolas',
  },
];

const AUTOPLAY_MS = 5000;

export default function BannerCarrossel() {
  const [ativo, setAtivo] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [reduzirMovimento, setReduzirMovimento] = useState(false);
  const toqueX = useRef(null);
  const retomarTimer = useRef(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduzirMovimento(media.matches);
    const onChange = (event) => setReduzirMovimento(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const ir = useCallback((indice) => {
    setAtivo(((indice % SLIDES.length) + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (pausado || reduzirMovimento) return undefined;
    const timer = setInterval(() => setAtivo((atual) => (atual + 1) % SLIDES.length), AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [pausado, reduzirMovimento, ativo]);

  useEffect(() => () => clearTimeout(retomarTimer.current), []);

  const pausarPorToque = () => {
    setPausado(true);
    clearTimeout(retomarTimer.current);
    retomarTimer.current = setTimeout(() => setPausado(false), 8000);
  };

  return (
    <section
      aria-label="Destaques da loja"
      aria-roledescription="carrossel"
      className="relative w-full overflow-hidden bg-ink"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPausado(false);
      }}
      onTouchStart={(event) => {
        toqueX.current = event.touches[0]?.clientX ?? null;
        pausarPorToque();
      }}
      onTouchEnd={(event) => {
        const inicio = toqueX.current;
        const fim = event.changedTouches[0]?.clientX;
        toqueX.current = null;
        if (inicio == null || fim == null) return;
        const delta = fim - inicio;
        if (Math.abs(delta) > 40) ir(ativo + (delta < 0 ? 1 : -1));
      }}
    >
      <div className="relative h-[340px] w-full sm:h-[400px] lg:h-[480px]">
        {SLIDES.map((slide, indice) => {
          const visivel = indice === ativo;
          return (
            <div
              key={slide.id}
              aria-hidden={!visivel}
              className={`absolute inset-0 transition-opacity duration-700 ${visivel ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
            >
              <img
                {...fotoProps(slide.imagem)}
                alt={slide.alt}
                className={`h-full w-full object-cover ${slide.posicao}`}
                decoding="async"
                loading={indice === 0 ? 'eager' : 'lazy'}
                fetchPriority={indice === 0 ? 'high' : 'auto'}
                draggable="false"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-ink/75 via-ink/45 to-ink/10" aria-hidden="true" />
              <div className="container-x absolute inset-0 flex items-center">
                <div className="max-w-xl text-cream">
                  <p className="text-sm font-bold uppercase tracking-[0.18em] text-sand">
                    Da coragem, ao estilo!
                  </p>
                  <h2 className="mt-2 font-serif text-4xl leading-tight md:text-5xl">
                    {slide.titulo}
                  </h2>
                  <p className="mt-3 max-w-md text-lg leading-relaxed text-cream/95">
                    {slide.texto}
                  </p>
                  <Link
                    to={slide.to}
                    tabIndex={visivel ? 0 : -1}
                    className="btn-cta mt-6"
                  >
                    {slide.cta} <ArrowIcon width={18} height={18} />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          aria-label="Banner anterior"
          onClick={() => ir(ativo - 1)}
          className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-cream/90 text-xl font-bold text-ink shadow-md transition hover:bg-cream md:left-6"
        >
          <span aria-hidden="true">‹</span>
        </button>
        <button
          type="button"
          aria-label="Próximo banner"
          onClick={() => ir(ativo + 1)}
          className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-cream/90 text-xl font-bold text-ink shadow-md transition hover:bg-cream md:right-6"
        >
          <span aria-hidden="true">›</span>
        </button>

        <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1">
          {SLIDES.map((slide, indice) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Ir para o banner ${indice + 1}: ${slide.titulo}`}
              aria-current={indice === ativo}
              onClick={() => ir(indice)}
              className="flex h-11 w-8 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className={`block h-2.5 rounded-full transition-all duration-300 ${indice === ativo ? 'w-7 bg-cream' : 'w-2.5 bg-cream/50'}`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
