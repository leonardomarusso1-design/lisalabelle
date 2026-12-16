import { Link } from 'react-router-dom';
import { fotoProps } from '../lib/fotos';
import { colecaoPorSlug, contarColecao, textoContagem } from '../lib/colecoes';
import { kitsPossiveis } from '../lib/kit';

// Categorias em bolinhas logo abaixo do banner (estilo Shopify):
// círculo com foto + nome embaixo. Rolagem horizontal no mobile,
// centralizado no desktop. As fotos são estáticas (não esperam a API);
// a contagem de modelos/peças entra quando o catálogo carrega.
const BOLINHAS = [
  {
    id: 'feminino',
    nome: 'Feminino',
    to: '/categoria/feminino',
    imagem: '/fotos/camisolas/curta-rosa-p-1.webp',
    alt: 'Camisola curta rosa',
    posicao: 'object-[center_20%]',
  },
  {
    id: 'masculino',
    nome: 'Masculino',
    to: '/categoria/masculino',
    imagem: '/fotos/short/preto.webp',
    alt: 'Short tactel masculino preto',
    posicao: 'object-center',
  },
  {
    id: 'camisolas',
    nome: 'Camisolas',
    to: '/categoria/camisolas',
    imagem: '/fotos/camisolas/curta-vermelha-m-1.webp',
    alt: 'Camisola curta vermelha',
    posicao: 'object-[center_20%]',
  },
  {
    id: 'shorts',
    nome: 'Shorts',
    to: '/categoria/shorts',
    imagem: '/fotos/short/azul.webp',
    alt: 'Short tactel masculino azul',
    posicao: 'object-center',
  },
  {
    id: 'kits',
    nome: 'Kits',
    to: '/produto/SM01#kit',
    imagem: '/fotos/kits/kit-verde-preto-cinza.webp',
    alt: 'Kit com três shorts tactel',
    posicao: 'object-center',
  },
];

export default function CategoriasBolinhas({ agrupadosEmEstoque = [], status, produtoShort }) {
  const contagem = (bolinha) => {
    if (status !== 'ready') return ' ';
    if (bolinha.id === 'kits') {
      const kits = produtoShort ? kitsPossiveis(produtoShort) : 0;
      return kits > 0
        ? `kit com 3 · R$ 67,90`
        : 'kit com 3 shorts';
    }
    const colecao = colecaoPorSlug(bolinha.id);
    return colecao ? textoContagem(contarColecao(agrupadosEmEstoque, colecao)) : ' ';
  };

  return (
    <section aria-labelledby="categorias-titulo" className="py-7 md:py-9">
      <h2 id="categorias-titulo" className="container-x text-center font-serif text-2xl md:text-3xl">
        Comprar por categoria
      </h2>
      <ul className="no-scrollbar mt-5 flex snap-x gap-5 overflow-x-auto px-4 pb-1 md:justify-center md:gap-8 md:px-8">
        {BOLINHAS.map((bolinha) => (
          <li key={bolinha.id} className="shrink-0 snap-start">
            <Link
              to={bolinha.to}
              className="group flex w-28 flex-col items-center text-center md:w-36"
            >
              <span className="block h-20 w-20 overflow-hidden rounded-full bg-sand ring-2 ring-sand ring-offset-2 ring-offset-cream transition group-hover:ring-cta sm:h-24 sm:w-24">
                <img
                  {...fotoProps(bolinha.imagem)}
                  alt={bolinha.alt}
                  className={`h-full w-full object-cover ${bolinha.posicao} transition-transform duration-500 group-hover:scale-105`}
                  loading="lazy"
                  decoding="async"
                  draggable="false"
                />
              </span>
              <span className="mt-3 font-semibold leading-tight group-hover:text-cta">
                {bolinha.nome}
              </span>
              <span className="mt-0.5 min-h-[1.5em] text-sm leading-snug text-ink/70">
                {contagem(bolinha)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
