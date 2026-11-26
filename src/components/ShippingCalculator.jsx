import { useState } from 'react';
import { TruckIcon } from './Icons';
import { money } from '../lib/format';

export default function ShippingCalculator({ price = 0 }) {
  const [cep, setCep] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const formatCep = (v) => {
    const raw = v.replace(/\D/g, '').slice(0, 8);
    if (raw.length > 5) return `${raw.slice(0, 5)}-${raw.slice(5)}`;
    return raw;
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    const clean = cep.replace(/\D/g, '');
    if (clean.length !== 8) {
      setError('Digite um CEP válido com 8 dígitos.');
      setResult(null);
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    // Tentativa rápida via ViaCEP (se offline ou falhar, usa simulação direta baseada no primeiro dígito)
    let uf = 'SP';
    let cidade = 'Sua região';
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      const data = await res.json();
      if (!data.erro && data.uf) {
        uf = data.uf;
        cidade = `${data.localidade} - ${data.uf}`;
      }
    } catch {
      // Offline fallback
    }

    // Regras de frete realistas para vestuário:
    const isFree = price >= 199;
    const isSudeste = ['SP', 'RJ', 'MG', 'ES'].includes(uf);
    const pacPrice = isFree ? 0 : (isSudeste ? 14.90 : 24.90);
    const pacDays = isSudeste ? '4 a 6 dias úteis' : '7 a 10 dias úteis';
    const sedexPrice = isSudeste ? 22.90 : 38.90;
    const sedexDays = isSudeste ? '1 a 3 dias úteis' : '3 a 5 dias úteis';

    setTimeout(() => {
      setResult({
        cidade,
        options: [
          {
            nome: 'PAC Correios',
            prazo: pacDays,
            valor: pacPrice === 0 ? 'Grátis' : money(pacPrice),
            destaque: pacPrice === 0 ? 'Frete Grátis' : null,
          },
          {
            nome: 'Sedex Expresso',
            prazo: sedexDays,
            valor: money(sedexPrice),
            destaque: 'Mais rápido',
          },
        ],
      });
      setLoading(false);
    }, 350);
  };

  return (
    <div className="mt-6 border-t border-sand pt-5">
      <div className="flex items-center gap-2 text-ink">
        <TruckIcon width={20} height={20} className="text-cta" />
        <span className="font-semibold text-sm">Calcular prazo e frete de entrega</span>
      </div>

      <form onSubmit={handleCalculate} className="mt-2.5 flex gap-2">
        <input
          type="text"
          value={cep}
          onChange={(e) => {
            setCep(formatCep(e.target.value));
            setError('');
          }}
          placeholder="00000-000"
          maxLength={9}
          aria-label="CEP para entrega"
          className="w-36 rounded-none border border-sand bg-white px-3 py-2 text-sm outline-none transition focus:border-cta"
        />
        <button
          type="submit"
          disabled={loading}
          className="border border-ink bg-ink px-4 py-2 text-xs font-semibold text-cream transition hover:bg-cta hover:border-cta disabled:opacity-50"
        >
          {loading ? 'Calculando…' : 'Calcular'}
        </button>
        <a
          href="https://buscacepinter.correios.com.br/app/endereco/index.php"
          target="_blank"
          rel="noreferrer"
          className="self-center text-xs text-ink/60 underline hover:text-cta"
        >
          Não sei o CEP
        </a>
      </form>

      {error && <p className="mt-2 text-xs text-cta">{error}</p>}

      {result && (
        <div className="mt-3 rounded border border-sand/80 bg-sand/20 p-3 text-xs">
          <p className="font-semibold text-ink">Opções para {result.cidade}:</p>
          <ul className="mt-2 space-y-1.5">
            {result.options.map((opt) => (
              <li key={opt.nome} className="flex items-center justify-between border-b border-sand/40 pb-1 last:border-0 last:pb-0">
                <div>
                  <span className="font-medium text-ink">{opt.nome}</span>
                  <span className="text-ink/60"> ({opt.prazo})</span>
                  {opt.destaque && (
                    <span className="ml-2 rounded bg-cta/15 px-1.5 py-0.5 text-[10px] font-bold text-cta">
                      {opt.destaque}
                    </span>
                  )}
                </div>
                <strong className={opt.valor === 'Grátis' ? 'text-cta font-bold' : 'text-ink'}>
                  {opt.valor}
                </strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
