import { useState } from 'react';
import { colorHex } from '../lib/colors';
import { moneyFromCents } from '../lib/format';
import {
  KIT_PRECO_CENTAVOS,
  KIT_QUANTIDADE,
  alocarKit,
  coresDoKit,
  itemKit,
  tamanhosKit,
} from '../lib/kit';

// Bloco de oferta do kit na página do short: escolha de tamanho, cores
// alocadas automaticamente (distintas sempre que o estoque permite) e
// entrada na sacola como um item só de R$ 67,90.
export default function KitOferta({ product, add, setOpen }) {
  const opcoes = tamanhosKit(product);
  const [escolhido, setEscolhido] = useState('');
  const [adicionado, setAdicionado] = useState(false);

  const tamanho = opcoes.some((opcao) => opcao.tamanho === escolhido && opcao.disponivel)
    ? escolhido
    : (opcoes.find((opcao) => opcao.disponivel)?.tamanho || '');
  const componentes = tamanho ? alocarKit(product.variantes, tamanho) : null;

  const precoUnitario = product.precoCentavos || 3190;
  const precoSeparado = precoUnitario * KIT_QUANTIDADE;
  const economia = precoSeparado - KIT_PRECO_CENTAVOS;

  const adicionar = () => {
    const item = tamanho ? itemKit(product, tamanho) : null;
    if (!item) return;
    add(item);
    setAdicionado(true);
    setOpen(true);
  };

  return (
    <section
      id="kit"
      aria-labelledby="kit-titulo"
      className="mt-6 scroll-mt-28 border-2 border-cta bg-white p-4 md:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 id="kit-titulo" className="font-serif text-2xl leading-tight">
          Kit com 3 shorts — {moneyFromCents(KIT_PRECO_CENTAVOS)}
        </h2>
        {economia > 0 && (
          <span className="bg-cta px-2 py-1 text-sm font-bold text-cream">
            Economize {moneyFromCents(economia)}
          </span>
        )}
      </div>
      <p className="mt-2 text-ink/80">
        Leve 3 shorts tactel masculino por {moneyFromCents(KIT_PRECO_CENTAVOS)}.
        Comprando separados, sairia por {moneyFromCents(precoSeparado)}
        {' '}({KIT_QUANTIDADE} × {moneyFromCents(precoUnitario)}).
        Você escolhe o tamanho; as cores vão variadas, conforme o estoque.
      </p>

      <p className="mt-4 font-semibold">
        Tamanho do kit: <span className="font-normal text-cta">{tamanho || 'escolha'}</span>
      </p>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Tamanho do kit">
        {opcoes.map((opcao) => {
          const ativo = tamanho === opcao.tamanho;
          return (
            <button
              key={opcao.tamanho}
              type="button"
              role="radio"
              aria-checked={ativo}
              disabled={!opcao.disponivel}
              title={opcao.disponivel
                ? `Tamanho ${opcao.tamanho}`
                : `Tamanho ${opcao.tamanho}: menos de 3 em estoque, sem kit`}
              onClick={() => { setEscolhido(opcao.tamanho); setAdicionado(false); }}
              className={`min-h-11 min-w-11 border px-4 font-semibold ${ativo ? 'border-ink bg-ink text-cream' : 'border-ink/30 bg-white'} ${opcao.disponivel ? '' : 'cursor-not-allowed text-muted line-through'}`}
            >
              {opcao.tamanho}
            </button>
          );
        })}
      </div>

      {componentes ? (
        <div className="mt-4">
          <p className="font-semibold">Cores que vão no seu kit:</p>
          <ul className="mt-2 flex flex-wrap gap-2" aria-label={`Cores do kit: ${coresDoKit(componentes)}`}>
            {componentes.map((componente) => (
              <li
                key={componente.variantId}
                className="inline-flex min-h-11 items-center gap-2 border border-sand bg-cream px-3 font-medium"
              >
                <span
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 rounded-full border border-ink/30"
                  style={{ backgroundColor: colorHex(componente.cor, product.coresHex) }}
                />
                {componente.cor}{componente.quantity > 1 ? ` ×${componente.quantity}` : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-4 font-semibold">
          Nenhum tamanho tem 3 shorts em estoque para montar o kit agora.
        </p>
      )}

      <button
        type="button"
        onClick={adicionar}
        disabled={!componentes}
        className="btn-cta mt-4 w-full"
      >
        {adicionado
          ? 'Kit na sacola'
          : `Adicionar kit à sacola · ${moneyFromCents(KIT_PRECO_CENTAVOS)}`}
      </button>
      <p className="mt-2 text-sm text-ink/70">
        O kit entra na sacola como um item só, já com as 3 cores separadas.
      </p>
    </section>
  );
}
