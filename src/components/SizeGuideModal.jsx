import { CloseIcon } from './Icons';

const LINHAS = [
  ['40 P', '72 a 78 cm', '92 a 98 cm'],
  ['42 M', '78 a 84 cm', '98 a 104 cm'],
  ['46 G', '88 a 96 cm', '108 a 116 cm'],
  ['48 GG', '96 a 104 cm', '116 a 124 cm'],
];

export default function SizeGuideModal({ isOpen, onClose, tipo = 'short', medidas = '' }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Guia de medidas">
      <div className="absolute inset-0 bg-ink/60" onClick={onClose} />
      <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto bg-cream p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-sand pb-4">
          <div>
            <h3 className="font-serif text-2xl">Guia de medidas</h3>
            <p className="mt-1 text-muted">
              {tipo === 'short'
                ? 'Tabela genérica de short tactel masculino. As medidas são aproximadas e não foram tiradas desta peça.'
                : (medidas ? 'Medidas publicadas pela loja para esta peça.' : 'A loja ainda não publicou as medidas desta peça.')}
            </p>
          </div>
          <button type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center" aria-label="Fechar guia de medidas">
            <CloseIcon width={22} height={22} />
          </button>
        </div>
        {tipo !== 'short' && medidas && <p className="mt-4 whitespace-pre-line">{medidas}</p>}
        {tipo === 'short' && (
          <table className="mt-4 w-full text-left">
            <thead className="border-b border-sand text-sm font-semibold text-muted">
              <tr>
                <th className="py-3">Tamanho</th>
                <th className="py-3">Cintura</th>
                <th className="py-3">Quadril</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {LINHAS.map(([tamanho, cintura, quadril]) => (
                <tr key={tamanho}>
                  <td className="py-3 font-semibold">{tamanho}</td>
                  <td className="py-3">{cintura}</td>
                  <td className="py-3">{quadril}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-4 text-muted">A página do produto mostra só as combinações que têm estoque.</p>
      </div>
    </div>
  );
}
