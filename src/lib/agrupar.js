// Agrupamento só de exibição: produtos irmãos (mesmo nome-base, um por
// tamanho/cor, como as camisolas P/M/G cadastradas separados) viram um card
// só na vitrine. Os registros, slugs e variant_id do Supabase não mudam —
// a compra continua na página de cada produto, com o estoque real dele.

const TAMANHO_FINAL = /\s*[-–—·]?\s*(PP|P|M|G|GG|XG|G1|G2|G3)$/i;
// "Camisola Feminina Confort — Tam. M" -> "Camisola Feminina Confort"
const TAMANHO_TAM = /\s*[-–—·]?\s*tam(?:anho)?\.?\s*(PP|P|M|G|GG|XG|G1|G2|G3|\d{2})\s*$/i;

export function nomeBase(nome) {
  return String(nome || '')
    .replace(TAMANHO_TAM, '')
    .replace(TAMANHO_FINAL, '')
    .replace(/\s*[-–—·]\s*$/, '')
    .trim();
}

const NOMES_CURTOS = [
  [/^short tactel masculino/i, 'Short tactel masculino'],
  [/^bermuda short masculino tactel/i, 'Short tactel masculino'],
];

export function nomeCurto(nome) {
  const base = nomeBase(nome);
  for (const [padrao, curto] of NOMES_CURTOS) {
    if (padrao.test(base)) return curto;
  }
  return base;
}

export function estoqueTotal(product) {
  return (product?.variantes || []).reduce((sum, v) => sum + (Number(v.estoque) || 0), 0);
}

export function emEstoque(product) {
  return estoqueTotal(product) > 0;
}

function chaveGrupo(product) {
  return `${product.categoriaSlug || ''}|${nomeBase(product.nome).toLowerCase()}`;
}

// Irmãos de um produto (mesmo nome-base na mesma categoria), em estoque primeiro.
export function irmaosDe(products, product) {
  if (!product) return [];
  const chave = chaveGrupo(product);
  return (products || [])
    .filter((item) => chaveGrupo(item) === chave)
    .sort((a, b) => Number(emEstoque(b)) - Number(emEstoque(a)));
}

export function tamanhoDoProduto(product) {
  const tamanhos = product?.valores?.Tamanho || [];
  if (tamanhos.length === 1) return tamanhos[0];
  const nome = String(product?.nome || '');
  const match = nome.match(TAMANHO_TAM) || nome.match(TAMANHO_FINAL);
  return match ? match[1].toUpperCase() : '';
}

export function agruparProdutos(products) {
  const grupos = new Map();
  for (const product of products || []) {
    const chave = chaveGrupo(product);
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(product);
  }

  const agrupados = [...grupos.values()].map((irmaos) => {
    const ordenados = irmaos.slice().sort((a, b) => Number(emEstoque(b)) - Number(emEstoque(a)));
    const principal = ordenados[0];
    if (ordenados.length === 1) {
      return { ...principal, nome: nomeCurto(principal.nome), nomeOriginal: principal.nome, irmaos: ordenados };
    }

    const variantes = [];
    const imagens = [];
    const urlsVistas = new Set();
    const valores = {};
    const coresHex = {};
    for (const irmao of ordenados) {
      const tamanho = tamanhoDoProduto(irmao);
      for (const variante of irmao.variantes || []) {
        variantes.push({
          ...variante,
          atributos: {
            ...(tamanho && !variante.atributos?.Tamanho ? { Tamanho: tamanho } : {}),
            ...(variante.atributos || {}),
          },
        });
      }
      for (const img of irmao.imagens || []) {
        if (img.url && !urlsVistas.has(img.url)) {
          urlsVistas.add(img.url);
          imagens.push(img);
        }
      }
      for (const [opcao, lista] of Object.entries(irmao.valores || {})) {
        valores[opcao] = valores[opcao] || [];
        for (const valor of lista || []) {
          if (!valores[opcao].includes(valor)) valores[opcao].push(valor);
        }
      }
      if (tamanho) {
        valores.Tamanho = valores.Tamanho || [];
        if (!valores.Tamanho.includes(tamanho)) valores.Tamanho.push(tamanho);
      }
      Object.assign(coresHex, irmao.coresHex || {});
    }

    const precosEmEstoque = variantes.filter((v) => v.estoque > 0).map((v) => v.precoCentavos).filter(Boolean);
    const precos = variantes.map((v) => v.precoCentavos).filter(Boolean);
    const precoCentavos = Math.min(...(precosEmEstoque.length ? precosEmEstoque : precos.length ? precos : [principal.precoCentavos]));
    return {
      ...principal,
      nome: nomeCurto(principal.nome),
      nomeOriginal: principal.nome,
      variantes,
      imagens,
      valores,
      coresHex,
      opcoes: [...new Set(ordenados.flatMap((i) => i.opcoes || []))],
      precoCentavos,
      preco: precoCentavos / 100,
      irmaos: ordenados,
    };
  });

  return agrupados.sort((a, b) => {
    const estoque = Number(emEstoque(b)) - Number(emEstoque(a));
    if (estoque) return estoque;
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
}
