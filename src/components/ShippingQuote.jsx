import { useEffect, useRef, useState } from 'react';
import { moneyFromCents } from '../lib/format';
import { expandirItens } from '../lib/kit';

function rotulo(opcao) {
  const quem = [opcao.transportadora, opcao.servico].filter(Boolean).join(' · ');
  const preco = opcao.precoCentavos === 0 ? 'grátis' : moneyFromCents(opcao.precoCentavos);
  const prazo = Number.isInteger(opcao.prazoDias) ? `${opcao.prazoDias} dias úteis` : '';
  return [quem, preco, prazo].filter(Boolean).join(' · ');
}

export default function ShippingQuote({ items, cep: cepExterno, escolha = false, value = '', onChange, onQuote }) {
  const [cepLocal, setCepLocal] = useState('');
  const [state, setState] = useState({ status: 'idle', opcoes: [], aviso: '', erro: '' });
  const valueRef = useRef(value);
  valueRef.current = value;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onQuoteRef = useRef(onQuote);
  onQuoteRef.current = onQuote;
  const controlado = cepExterno != null;
  const cep = controlado ? cepExterno : cepLocal;
  const chave = JSON.stringify(expandirItens(items || []));

  useEffect(() => {
    const numeros = String(cep || '').replace(/\D/g, '');
    if (numeros.length !== 8) {
      const vazio = { status: 'idle', opcoes: [], aviso: '', erro: '' };
      setState(vazio);
      onQuoteRef.current?.(vazio);
      onChangeRef.current?.('');
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((atual) => ({ ...atual, status: 'loading', erro: '' }));
      try {
        const res = await fetch('/api/frete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ cep: numeros, items: JSON.parse(chave) }),
        });
        const data = await res.json().catch(() => ({}));
        if (controller.signal.aborted) return;
        if (!res.ok) {
          const erro = { status: 'error', opcoes: [], aviso: '', erro: data.erro || 'Não foi possível calcular o frete.' };
          setState(erro);
          onQuoteRef.current?.(erro);
          onChangeRef.current?.('');
          return;
        }
        const opcoes = Array.isArray(data.opcoes) ? data.opcoes : [];
        const pronto = { status: 'ready', opcoes, aviso: data.aviso || '', erro: data.erro || '' };
        setState(pronto);
        onQuoteRef.current?.(pronto);
        if (escolha) {
          const atual = valueRef.current;
          const ainda = opcoes.some((opcao) => opcao.id === atual);
          onChangeRef.current?.(ainda ? atual : (opcoes[0]?.id || ''));
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        const erro = { status: 'error', opcoes: [], aviso: '', erro: 'Não foi possível calcular o frete.' };
        setState(erro);
        onQuoteRef.current?.(erro);
        onChangeRef.current?.('');
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cep, chave, escolha]);

  const numeros = String(cep || '').replace(/\D/g, '');

  return (
    <div>
      {!controlado && (
        <label className="grid gap-1 text-sm font-semibold">
          Calcular frete pelo CEP
          <input
            inputMode="numeric"
            autoComplete="postal-code"
            value={cepLocal}
            onChange={(event) => setCepLocal(event.target.value)}
            placeholder="00000-000"
            className="min-h-11 w-full border border-sand bg-white px-3 outline-none focus:border-cta"
          />
        </label>
      )}
      {numeros.length !== 8 && <p className="mt-2 text-sm text-muted">Informe o CEP para ver prazo e valor.</p>}
      {state.status === 'loading' && <p className="mt-2 text-sm text-muted">Calculando frete…</p>}
      {state.erro && <p className="mt-2 text-sm font-semibold" role="alert">{state.erro}</p>}
      {state.aviso && <p className="mt-2 text-sm text-muted">{state.aviso}</p>}
      {state.opcoes.length > 0 && (
        escolha ? (
          <fieldset className="mt-3">
            <legend className="text-sm font-semibold">Opções de envio</legend>
            <div className="mt-2 grid gap-2">
              {state.opcoes.map((opcao) => (
                <label key={opcao.id} className="flex min-h-11 cursor-pointer items-center gap-3 border border-sand bg-white px-3">
                  <input
                    type="radio"
                    name="frete"
                    className="h-5 w-5 accent-[#A85A42]"
                    checked={value === opcao.id}
                    onChange={() => onChange?.(opcao.id)}
                  />
                  <span>{rotulo(opcao)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <ul className="mt-3 grid gap-2">
            {state.opcoes.map((opcao) => (
              <li key={opcao.id} className="border border-sand bg-white px-3 py-3">{rotulo(opcao)}</li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
