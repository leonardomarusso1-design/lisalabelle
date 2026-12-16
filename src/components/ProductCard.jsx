import { useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from './Reveal';
import { colorHex } from '../lib/colors';
import { moneyFromCents } from '../lib/format';
import { fotoProps } from '../lib/fotos';
import { describeAttributes, isValueAvailable, photosFor, totalStock } from '../lib/variants';
import { nomeCurto } from '../lib/agrupar';
import { KIT_PRECO_CENTAVOS, ehProdutoShort } from '../lib/kit';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

// Skeleton com o mesmo formato do card (imagem, título de 2 linhas,
// preço e botão) para a grade não pular quando o catálogo chega.
export function ProductCardSkeleton() {
  return (
    <div className="flex h-full flex-col" aria-hidden="true">
      <div className="skeleton aspect-[3/4] w-full animate-shimmer rounded-2xl bg-sand" />
      <div className="skeleton mt-3 h-5 w-1/3 animate-shimmer" />
      <div className="skeleton mt-2 h-10 w-3/4 animate-shimmer" />
      <div className="skeleton mb-3 mt-2 h-5 w-1/2 animate-shimmer" />
      <div className="skeleton mt-auto h-12 w-full animate-shimmer" />
    </div>
  );
}

export default function ProductCard({ product, index = 0 }) {
  const { add, setOpen } = useCart();
  const { whatsapp } = useStore();
  const nome = nomeCurto(product.nome);
  // Compra continua primária (checkout InfinitePay). WhatsApp é o caminho
  // secundário para dúvida, com o nome do produto já na mensagem.
  const waProduto = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Olá! Quero saber mais sobre ${nome} na Lisa La Belle.`)}`
    : '';
  const cores = product.valores?.Cor || [];
  const tamanhos = product.valores?.Tamanho || [];
  const [cor, setCor] = useState('');
  const fotos = photosFor(product.imagens, cor ? { Cor: cor } : {});
  const capa = fotos[0];
  const estoque = totalStock(product);
  const esgotado = estoque === 0;
  const compraveis = (product.variantes || []).filter((variant) => variant.estoque > 0);
  const corSortida = cores.some((nomeCor) => /^sortid/i.test(nomeCor));
  const coresEscolhiveis = cores.filter((nomeCor) => !/^sortid/i.test(nomeCor));
  // Hover só troca para outra foto da MESMA cor da capa/selecionada —
  // nunca mostra uma cor diferente da que está na capa. Peça de cor
  // única (sem escolha de cor) pode mostrar a segunda foto dela mesma.
  const corDaCapa = cor || capa?.cor || '';
  const segunda = fotos.slice(1).find((foto) => (
    corDaCapa
      ? foto.cor === corDaCapa
      : !foto.cor && coresEscolhiveis.length === 0
  ));
  const tamanhosEmEstoque = tamanhos.filter((tam) =>
    compraveis.some((variant) => variant.atributos?.Tamanho === tam));
  const precos = [...new Set(compraveis.map((v) => v.precoCentavos).filter(Boolean))];
  const precosVariam = precos.length > 1;
  const unico = compraveis.length === 1 ? compraveis[0] : null;
  const temKit = ehProdutoShort(product) && estoque >= 3;

  const adicionar = () => {
    if (!unico) return;
    const fotosVariante = photosFor(product.imagens, unico.atributos || {});
    add({
      key: String(unico.id),
      variantId: unico.id,
      sku: product.slug,
      nome,
      detalhe: describeAttributes(unico.atributos, product.opcoes) || 'Único',
      cor: unico.atributos?.Cor || '',
      tam: unico.atributos?.Tamanho || '',
      preco: unico.precoCentavos / 100,
      precoCentavos: unico.precoCentavos,
      qty: 1,
      max: unico.estoque,
      imagem: fotosVariante[0]?.url || capa?.url || '',
    });
    setOpen(true);
  };

  return (
    <Reveal delay={(index % 4) * 60} className="h-full">
      <article className="group flex h-full flex-col">
        <Link to={`/produto/${product.slug}`} className="block">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-white">
            {capa && (
              <img
                {...fotoProps(capa.url)}
                alt={capa.alt || nome}
                className={`h-full w-full object-cover object-center transition-opacity duration-300 ${segunda ? 'group-hover:opacity-0' : ''} ${esgotado ? 'opacity-70' : ''}`}
                loading={index < 2 ? 'eager' : 'lazy'}
                decoding="async"
              />
            )}
            {segunda && (
              <img
                {...fotoProps(segunda.url)}
                alt=""
                className="absolute inset-0 h-full w-full object-cover object-center opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                loading="lazy"
                decoding="async"
              />
            )}
            {!capa && <span className="flex h-full items-center justify-center px-3 text-center text-sm font-semibold">Sem foto publicada</span>}
            {esgotado && <span className="absolute left-2 top-2 bg-ink px-2 py-1 text-sm font-semibold text-cream">Indisponível</span>}
            {!esgotado && estoque > 0 && estoque <= 3 && (
              <span className="absolute left-2 top-2 bg-cream px-2 py-1 text-sm font-semibold">
                {estoque} em estoque
              </span>
            )}
            {temKit && (
              <span className="absolute right-2 top-2 bg-cta px-2 py-1 text-sm font-bold text-cream">
                Kit com 3
              </span>
            )}
          </div>
        </Link>

        <div className="flex flex-1 flex-col">
          {product.categoria && <p className="mt-3 text-sm font-medium text-ink/70">{product.categoria}</p>}
          <h3 className="mt-1 min-h-[2.75em] font-semibold leading-snug line-clamp-2">
            <Link to={`/produto/${product.slug}`} className="hover:text-cta">{nome}</Link>
          </h3>
          <p className="mt-1 min-h-[3em] text-sm font-medium leading-normal text-ink/75 line-clamp-2">
            {tamanhosEmEstoque.length > 0
              ? `Tamanhos em estoque: ${tamanhosEmEstoque.join(' · ')}`
              : corSortida
                ? 'Cor sortida — as fotos mostram exemplos, sem escolha de cor.'
                : ' '}
            {corSortida && tamanhosEmEstoque.length > 0
              ? ' Cor sortida, sem escolha de cor.'
              : ''}
          </p>
          <p className="mt-1 text-lg font-bold">
            {precosVariam && <span className="text-sm font-medium text-ink/70">a partir de </span>}
            {moneyFromCents(product.precoCentavos)}
          </p>
          {temKit && (
            <Link
              to={`/produto/${product.slug}#kit`}
              className="inline-flex min-h-11 items-center font-semibold text-cta underline"
            >
              Kit com 3 por {moneyFromCents(KIT_PRECO_CENTAVOS)}
            </Link>
          )}

          {coresEscolhiveis.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center" role="group" aria-label="Cores">
              {coresEscolhiveis.map((nomeCor) => {
                const ativo = cor === nomeCor;
                const disponivel = isValueAvailable(
                  product.variantes, product.opcoes || [], {}, 'Cor', nomeCor,
                );
                return (
                  <button
                    key={nomeCor}
                    type="button"
                    aria-pressed={ativo}
                    aria-label={disponivel ? nomeCor : `${nomeCor}, esgotada`}
                    title={disponivel ? nomeCor : `${nomeCor} esgotada`}
                    disabled={!disponivel}
                    onClick={() => setCor(ativo ? '' : nomeCor)}
                    className="flex h-11 w-9 items-center justify-center disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-5 w-5 rounded-full border border-ink/30 ${ativo ? 'ring-2 ring-cta ring-offset-2' : ''}`}
                      style={{ backgroundColor: colorHex(nomeCor, product.coresHex) }}
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-auto pt-3">
            {esgotado ? (
              <>
                <p className="text-sm font-semibold">Esgotado no momento</p>
                {waProduto && (
                  <a
                    href={waProduto}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex min-h-11 w-full items-center justify-center border border-ink/25 bg-white/70 px-3 text-sm font-semibold transition hover:border-cta hover:text-cta"
                  >
                    Avisar quando voltar
                  </a>
                )}
              </>
            ) : (
              <>
                {unico ? (
                  <button type="button" onClick={adicionar} className="btn-cta w-full">
                    Adicionar à sacola
                  </button>
                ) : (
                  <Link to={`/produto/${product.slug}`} className="btn-cta w-full">
                    Comprar agora
                  </Link>
                )}
                {waProduto && (
                  <a
                    href={waProduto}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex min-h-11 w-full items-center justify-center border border-ink/25 bg-white/70 px-3 text-sm font-semibold transition hover:border-cta hover:text-cta"
                  >
                    Perguntar no WhatsApp
                  </a>
                )}
              </>
            )}
          </div>
        </div>
      </article>
    </Reveal>
  );
}
