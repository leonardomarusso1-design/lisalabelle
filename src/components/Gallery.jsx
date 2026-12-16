import { useEffect, useRef, useState } from 'react';
import { CloseIcon } from './Icons';
import { fotoProps } from '../lib/fotos';

export default function Gallery({ photos = [], nome }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const scroller = useRef(null);
  const closeRef = useRef(null);
  const ids = (photos || []).map((foto) => foto.url).join('|');

  useEffect(() => {
    setActive(0);
    setOpen(false);
    if (scroller.current) scroller.current.scrollTo({ left: 0 });
  }, [ids]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key === 'ArrowRight') setActive((i) => Math.min(photos.length - 1, i + 1));
      if (event.key === 'ArrowLeft') setActive((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, photos.length]);

  if (!photos?.length) {
    return (
      <div className="flex aspect-[3/4] w-full max-w-[420px] items-center justify-center bg-sand px-6 text-center" role="img" aria-label={`Sem foto publicada de ${nome}`}>
        <p className="font-semibold">Sem foto publicada</p>
      </div>
    );
  }

  const atual = photos[Math.min(active, photos.length - 1)];

  const onScroll = () => {
    const el = scroller.current;
    if (!el || !el.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    if (photos[index]) setActive(index);
  };

  const ir = (index) => {
    setActive(index);
    const el = scroller.current;
    if (el) el.scrollTo({ left: el.clientWidth * index, behavior: 'smooth' });
  };

  const zoomMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    event.currentTarget.style.setProperty('--zoom-x', `${x}%`);
    event.currentTarget.style.setProperty('--zoom-y', `${y}%`);
  };

  return (
    <div>
      <div
        ref={scroller}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto md:hidden"
        aria-label="Fotos da peça"
      >
        {photos.map((foto, index) => (
          <button
            key={foto.url}
            type="button"
            className="flex aspect-[3/4] w-full shrink-0 snap-center items-center justify-center overflow-hidden bg-sand"
            onClick={() => { setActive(index); setOpen(true); }}
            aria-label={`Ampliar foto ${index + 1} de ${photos.length}`}
          >
            <img
              {...fotoProps(foto.url)}
              alt={foto.alt || nome}
              className="h-full w-full object-cover object-center"
              draggable="false"
              decoding="async"
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <p className="mt-2 text-center text-sm text-muted md:hidden" aria-live="polite">
          Foto {active + 1} de {photos.length}. Arraste para o lado.
        </p>
      )}

      <div className="hidden gap-3 md:flex md:flex-row-reverse md:items-start">
        <button
          type="button"
          className="relative flex aspect-[3/4] w-full max-w-[480px] items-center justify-center overflow-hidden bg-sand"
          onMouseMove={zoomMove}
          onClick={() => setOpen(true)}
          aria-label={`Ampliar foto ${active + 1} de ${photos.length}`}
        >
          <img
            {...fotoProps(atual.url)}
            alt={atual.alt || nome}
            className="h-full w-full object-cover object-center"
            decoding="async"
            fetchPriority="high"
          />
        </button>
        {photos.length > 1 && (
          <div className="flex max-h-[720px] w-24 shrink-0 flex-col gap-3 overflow-y-auto">
            {photos.map((foto, index) => (
              <button
                key={foto.url}
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Ver foto ${index + 1}`}
                aria-current={active === index}
                className={`aspect-[3/4] overflow-hidden bg-sand ${active === index ? 'ring-2 ring-cta ring-offset-2' : ''}`}
              >
                <img {...fotoProps(foto.url)} alt="" className="h-full w-full object-cover object-center" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        )}
      </div>

      {photos.length > 1 && (
        <div className="mt-3 hidden gap-2 md:flex">
          {photos.map((foto, index) => (
            <button key={`${foto.url}-dot`} type="button" className="sr-only" onClick={() => ir(index)}>
              Foto {index + 1}
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-label="Foto ampliada">
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center bg-cream text-ink" aria-label="Fechar foto">
            <CloseIcon />
          </button>
          {photos.length > 1 && (
            <>
              <button type="button" className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-cream" aria-label="Foto anterior" onClick={() => setActive((i) => (i === 0 ? photos.length - 1 : i - 1))}>‹</button>
              <button type="button" className="absolute right-16 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-cream" aria-label="Próxima foto" onClick={() => setActive((i) => (i === photos.length - 1 ? 0 : i + 1))}>›</button>
            </>
          )}
          <img {...fotoProps(atual.url)} alt={atual.alt || nome} className="max-h-[85vh] max-w-full object-contain" />
        </div>
      )}
    </div>
  );
}
