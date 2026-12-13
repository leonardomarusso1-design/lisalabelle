import { CloseIcon } from './Icons';

const LINHAS = [
  ['40', 'P'],
  ['42', 'M'],
  ['46', 'G'],
  ['48', 'GG'],
];

export default function SizeGuideModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Guia de tamanhos">
      <div className="absolute inset-0 bg-ink/60" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-cream p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-sand pb-4">
          <div>
            <h3 className="font-serif text-2xl">Tamanhos do short</h3>
            <p className="mt-1 text-sm text-ink/70">O número é o manequim. A letra é o tamanho correspondente.</p>
          </div>
          <button onClick={onClose} className="flex h-11 w-11 items-center justify-center" aria-label="Fechar guia de tamanhos">
            <CloseIcon width={22} height={22} />
          </button>
        </div>
        <table className="mt-4 w-full text-left text-sm">
          <thead className="border-b border-sand text-xs font-semibold uppercase tracking-wider text-ink/70">
            <tr>
              <th className="py-3">Manequim</th>
              <th className="py-3">Tamanho</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand">
            {LINHAS.map(([manequim, letra]) => (
              <tr key={manequim}>
                <td className="py-3 font-semibold">{manequim}</td>
                <td className="py-3">{letra}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-sm text-ink/75">
          Nem toda cor tem todos os tamanhos. A página do produto mostra o que está em estoque.
          As medidas em centímetros ainda não foram publicadas pela loja.
        </p>
      </div>
    </div>
  );
}
