import { useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from './Reveal';
import { colorHex } from '../lib/colors';
import { moneyFromCents } from '../lib/format';
import { fotoProps } from '../lib/fotos';
import { describeAttributes, photosFor, totalStock } from '../lib/variants';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[3/4] w-full animate-shimmer bg-sand" />
      <div className="skeleton mt-3 h-5 w-3/4 animate-shimmer" />
      <div className="skeleton mt-2 h-5 w-1/3 animate-shimmer" />
    </div>
  );
}

export default function ProductCard({ product, index = 0 }) {
  const { add, setOpen } = useCart();
  const { whatsapp } = useStore();
  // Compra continua primária (checkout InfinitePay). WhatsApp é o caminho
  // secundário para dúvida, com o nome do produto já na mensagem.
  const waProduto = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Olá! Quero saber mais sobre ${product.nome} na Lisa La Belle.`)}`
    : '';
  const cores = product.valores?.Cor || [];
  const tamanhos = product.valores?.Tamanho || [];
  const [cor, setCor] = useState('');
  const fotos = photosFor(product.imagens, cor ? { Cor: cor } : {});
  const capa = fotos[0];
  const segunda = fotos[1];
  const estoque = totalStock(product);
  const esgotado = estoque === 0;
  const compraveis = (product.variantes || []).filter((variant) => variant.estoque > 0);
  const corSortida = cores.some((nome) => /^sortid/i.test(nome));
  const coresEscolhiveis = cores.filter((nome) => !/^sortid/i.test(nome));
  const tamanhosEmEstoque = tamanhos.filter((tam) =>
    compraveis.some((variant) => variant.atributos?.Tamanho === tam));
  const precos = [...new Set(compraveis.map((v) => v.precoCentavos).filter(Boolean))];
  const precosVariam = precos.length > 1;
  const unico = compraveis.length === 1 ? compraveis[0] : null;

  const adicionar = () => {
    if (!unico) return;
    const fotosVariante = photosFor(product.imagens, unico.atributos || {});
    add({
      key: String(unico.id),
      variantId: unico.id,
      sku: product.slug,
      nome: product.nome,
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
    <Reveal delay={(index % 4) * 60}>
      <article className="group card-lift rounded-2xl">
        <Link to={`/produto/${product.slug}`} className="block">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-white">
            {capa && (
              <img
                {...fotoProps(capa.url)}
                alt={capa.alt || product.nome}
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
              <span className="absolute left-2 top-2 bg-cream px-2 py-1 text-sm font-semibold">{estoque} em estoque</span>
            )}
          </div>
          {product.categoria && <p className="mt-3 text-sm font-medium text-ink/70">{product.categoria}</p>}
          <h3 className="mt-1 font-semibold leading-snug line-clamp-2">{product.nome}</h3>
          {tamanhosEmEstoque.length > 0 && (
            <p className="mt-1 text-sm font-semibold">Tamanhos em estoque: {tamanhosEmEstoque.join(' · ')}</p>
          )}
          {corSortida && (
            <p className="mt-1 text-sm font-medium text-ink/75">Cor sortida — as fotos mostram exemplos, sem escolha de cor.</p>
          )}
          <p className="mt-1 font-serif text-2xl">
            {precosVariam && <span className="font-sans text-sm font-medium text-ink/70">a partir de </span>}
            {moneyFromCents(product.precoCentavos)}
          </p>
        </Link>
        {coresEscolhiveis.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Cores">
            {coresEscolhiveis.map((nome) => {
              const ativo = cor === nome;
              return (
                <button
                  key={nome}
                  type="button"
                  aria-pressed={ativo}
                  aria-label={nome}
                  title={nome}
                  onClick={() => setCor(ativo ? '' : nome)}
                  className={`h-11 w-11 rounded-full border border-ink/30 ${ativo ? 'ring-2 ring-cta ring-offset-2' : ''}`}
                  style={{ backgroundColor: colorHex(nome, product.coresHex) }}
                />
              );
            })}
          </div>
        )}
        {esgotado ? (
          <p className="mt-3 text-sm font-semibold">Esgotado no momento</p>
        ) : (
          <div className="mt-3">
            {unico && (
              <button type="button" onClick={adicionar} className="btn-cta hidden w-full md:inline-flex">
                Adicionar à sacola
              </button>
            )}
            <Link to={`/produto/${product.slug}`} className={`btn-cta w-full ${unico ? 'md:hidden' : ''}`}>
              Comprar agora
            </Link>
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
          </div>
        )}
        {esgotado && waProduto && (
          <a
            href={waProduto}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex min-h-11 w-full items-center justify-center border border-ink/25 bg-white/70 px-3 text-sm font-semibold transition hover:border-cta hover:text-cta"
          >
            Avisar quando voltar
          </a>
        )}
      </article>
    </Reveal>
  );
}
