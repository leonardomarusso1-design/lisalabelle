// Coleções da vitrine (só exibição, sem tabela nova no banco):
// Feminino junta as categorias reais "camisolas" + "feminino" + "joias";
// Masculino é a categoria real "shorts". Camisolas e Shorts continuam
// acessíveis direto. Header, rodapé, filtros e bolinhas usam esta lista
// fixa — a navegação aparece mesmo antes de a API responder.
import { estoqueTotal } from './agrupar';

export const COLECOES = [
  {
    slug: 'feminino',
    nome: 'Feminino',
    categorias: ['camisolas', 'feminino', 'joias'],
    descricao: 'Camisolas, joias e peças femininas à venda na Lisa La Belle, com estoque por variação.',
  },
  {
    slug: 'masculino',
    nome: 'Masculino',
    categorias: ['shorts'],
    descricao: 'Shorts masculinos à venda na Lisa La Belle, com estoque por cor e tamanho.',
  },
  {
    slug: 'camisolas',
    nome: 'Camisolas',
    categorias: ['camisolas'],
    descricao: 'Camisolas curta e longa à venda na Lisa La Belle, com estoque por variação.',
  },
  {
    slug: 'shorts',
    nome: 'Shorts',
    categorias: ['shorts'],
    descricao: 'Shorts à venda na Lisa La Belle, com estoque por cor e tamanho.',
  },
  {
    slug: 'joias',
    nome: 'Joias',
    categorias: ['joias'],
    descricao: 'Joias e semijoias à venda na Lisa La Belle, peças únicas com estoque limitado.',
  },
];

export const NAV_LINKS = [
  { to: '/produtos', label: 'Todas', end: true },
  ...COLECOES.map((colecao) => ({ to: `/categoria/${colecao.slug}`, label: colecao.nome })),
];

export function colecaoPorSlug(slug) {
  return COLECOES.find((colecao) => colecao.slug === slug) || null;
}

export function pertenceAColecao(product, colecao) {
  return Boolean(colecao && product?.categoriaSlug && colecao.categorias.includes(product.categoriaSlug));
}

// Contagem honesta: modelos agrupados em estoque + unidades somadas das variantes.
export function contarColecao(agrupadosEmEstoque, colecao) {
  const itens = (agrupadosEmEstoque || []).filter((product) => pertenceAColecao(product, colecao));
  return {
    modelos: itens.length,
    unidades: itens.reduce((sum, product) => sum + estoqueTotal(product), 0),
  };
}

export function textoContagem({ modelos, unidades }) {
  const modeloTxt = `${modelos} ${modelos === 1 ? 'modelo' : 'modelos'}`;
  const unidadeTxt = `${unidades} ${unidades === 1 ? 'peça' : 'peças'} em estoque`;
  return `${modeloTxt} · ${unidadeTxt}`;
}
