import { useState } from 'react';
import { CloseIcon } from './Icons';

const MEASURES = {
  Feminino: {
    headers: ['Tamanho', 'Busto (cm)', 'Cintura (cm)', 'Quadril (cm)', 'Veste'],
    rows: [
      ['P', '84 - 88', '66 - 70', '92 - 96', '36 - 38'],
      ['M', '89 - 94', '71 - 76', '97 - 102', '40 - 42'],
      ['G', '95 - 100', '77 - 82', '103 - 108', '44'],
      ['GG', '101 - 108', '83 - 90', '109 - 116', '46 - 48'],
    ],
  },
  Masculino: {
    headers: ['Tamanho', 'Tórax / Peito (cm)', 'Cintura (cm)', 'Quadril (cm)', 'Comprimento (cm)'],
    rows: [
      ['P', '92 - 96', '76 - 80', '92 - 96', '68 - 70'],
      ['M', '98 - 104', '82 - 88', '98 - 102', '71 - 73'],
      ['G', '106 - 112', '90 - 96', '104 - 108', '74 - 76'],
      ['GG', '114 - 120', '98 - 106', '110 - 116', '77 - 79'],
    ],
  },
  Shorts: {
    headers: ['Tamanho', 'Cintura c/ Elástico (cm)', 'Quadril (cm)', 'Comprimento (cm)', 'Manequim'],
    rows: [
      ['P', '70 - 80', '96 - 100', '40', '36 - 38'],
      ['M', '78 - 88', '102 - 106', '42', '40 - 42'],
      ['G', '86 - 98', '108 - 112', '44', '44'],
      ['GG', '96 - 108', '114 - 120', '46', '46 - 48'],
    ],
  },
};

export default function SizeGuideModal({ isOpen, onClose, categoria = 'Feminino', isShort = false }) {
  if (!isOpen) return null;

  const initialTab = isShort ? 'Shorts' : (categoria === 'Masculino' ? 'Masculino' : 'Feminino');
  const [tab, setTab] = useState(initialTab);
  const data = MEASURES[tab] || MEASURES.Feminino;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Tabela de Medidas">
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl overflow-hidden rounded-sm bg-cream p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-sand pb-4">
          <div>
            <h3 className="font-serif text-2xl font-bold text-ink">Guia de Medidas Oficial</h3>
            <p className="text-sm text-ink/70">Confira as medidas em centímetros para acertar no seu tamanho.</p>
          </div>
          <button onClick={onClose} className="flex h-11 w-11 items-center justify-center text-ink/70 hover:text-cta" aria-label="Fechar guia de medidas">
            <CloseIcon width={22} height={22} />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex gap-2 border-b border-sand pb-2">
          {Object.keys(MEASURES).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded px-4 py-2 font-semibold text-sm transition-colors ${
                tab === k ? 'bg-ink text-cream' : 'bg-sand/60 text-ink/80 hover:bg-sand'
              }`}
            >
              {k === 'Shorts' ? 'Shorts Tactel' : `Moda ${k}`}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand bg-sand/40 text-xs font-semibold uppercase tracking-wider text-ink/75">
              <tr>
                {data.headers.map((h) => (
                  <th key={h} className="px-3.5 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {data.rows.map((row, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? 'bg-cream' : 'bg-sand/20'}>
                  <td className="px-3.5 py-3 font-bold text-cta">{row[0]}</td>
                  {row.slice(1).map((val, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-3 text-ink/85">{val}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dicas de medição */}
        <div className="mt-5 rounded border border-sand bg-sand/30 p-4 text-xs text-ink/80 leading-relaxed">
          <p className="font-semibold text-ink text-sm mb-1">Como medir seu corpo:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li><strong>Busto/Tórax:</strong> Passe a fita métrica sobre a parte mais saliente do peito, mantendo a fita paralela ao chão.</li>
            <li><strong>Cintura:</strong> Meça na parte mais estreita da cintura, geralmente dois dedos acima do umbigo.</li>
            <li><strong>Quadril:</strong> Contorne a parte mais larga dos quadris e glúteos com a fita reta.</li>
            <li><strong>Dica Lisa La Belle:</strong> Nossos tecidos possuem elastano (Ribana, Suplex e Viscolycra), vestindo confortavelmente sem apertar. Se gostar de um caimento mais solto, opte pelo tamanho maior.</li>
          </ul>
        </div>

        <div className="mt-6 flex justify-end">
          <button onClick={onClose} className="btn-cta text-sm py-2 px-6">
            Entendi, voltar à peça
          </button>
        </div>
      </div>
    </div>
  );
}
