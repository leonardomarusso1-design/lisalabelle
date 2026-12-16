import { Link } from 'react-router-dom';
import { fotoProps } from '../lib/fotos';

// Categorias em bolinhas logo abaixo do banner (estilo Shopify):
// círculo com foto + só o nome bonito embaixo, sem subtítulo.
// Rolagem horizontal no mobile, centralizado no desktop.
// Fotos estáticas (não esperam a API); Joias só aparece quando há
// produto de joias em estoque, com a foto desse produto.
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

export default function CategoriasBolinhas({ agrupadosEmEstoque = [] }) {
  const joia = (agrupadosEmEstoque || []).find(
    (produto) => produto?.categoriaSlug === 'joias' && produto?.imagens?.[0]?.url,
  );
  const bolinhas = joia
    ? [
        ...BOLINHAS,
        {
          id: 'joias',
          nome: 'Joias',
          to: '/categoria/joias',
          imagem: joia.imagens[0].url,
          alt: joia.nome || 'Joias e semijoias',
          posicao: 'object-center',
        },
      ]
    : BOLINHAS;

  return (
    <section aria-labelledby="categorias-titulo" className="py-7 md:py-9">
      <h2 id="categorias-titulo" className="container-x text-center font-serif text-2xl md:text-3xl">
        Comprar por categoria
      </h2>
      <ul className="no-scrollbar mt-5 flex snap-x gap-5 overflow-x-auto px-4 pb-1 md:justify-center md:gap-8 md:px-8">
        {bolinhas.map((bolinha) => (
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
              <span className="mt-3 font-serif text-lg font-semibold leading-tight tracking-wide group-hover:text-cta md:text-xl">
                {bolinha.nome}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
