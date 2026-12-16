// Kit com 3 shorts tactel masculino (produto SM01): preço fechado do dono.
// O front manda os 3 shorts expandidos com kit:true; quem valida e precifica
// é o servidor. As funções aqui são puras para poder testar sem banco.
export const KIT = {
  slug: 'SM01',
  quantidade: 3,
  precoCentavos: 6790,
  nome: 'Kit com 3 shorts tactel masculino',
};

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export function isKitItem(item) {
  return item?.kit === true;
}

export function kitUnitCount(items) {
  return (items || []).reduce(
    (sum, item) => sum + (isKitItem(item) ? Number(item.quantity) || 0 : 0),
    0,
  );
}

// Quantos kits fechados há na sacola. 0 = sem kit. Quantidade de peças do
// kit que não fecha múltiplo de 3 é recusada: kit incompleto não tem o
// preço do kit.
export function kitGroups(items) {
  const unidades = kitUnitCount(items);
  if (unidades === 0) return 0;
  if (unidades % KIT.quantidade !== 0) {
    fail(400, `O kit tem ${KIT.quantidade} shorts. Confira as peças do kit e tente de novo.`);
  }
  return unidades / KIT.quantidade;
}

// Expande cada item do kit em linhas de 1 unidade. Assim o preço fechado do
// kit se distribui por unidade (2264/2263/2263) com total exato, mesmo
// quando o front manda 1 item com quantity 3 — 6790 não divide por 3.
// Itens fora do kit passam como estão.
export function expandKitItems(items) {
  const expanded = [];
  for (const item of items || []) {
    if (!isKitItem(item)) {
      expanded.push({ ...item, kit: false });
      continue;
    }
    for (let i = 0; i < item.quantity; i += 1) {
      expanded.push({ variant_id: item.variant_id, quantity: 1, kit: true });
    }
  }
  return expanded;
}

// Preço de cada unidade do kit, grupo a grupo: base igual para todas e os
// centavos que sobram vão para as primeiras unidades de cada grupo.
// 1 grupo -> [2264, 2263, 2263], somando exatamente 6790.
export function distributeKitUnitPrices(grupos) {
  const base = Math.floor(KIT.precoCentavos / KIT.quantidade);
  const resto = KIT.precoCentavos - base * KIT.quantidade;
  const precos = [];
  for (let grupo = 0; grupo < grupos; grupo += 1) {
    for (let unidade = 0; unidade < KIT.quantidade; unidade += 1) {
      precos.push(base + (unidade < resto ? 1 : 0));
    }
  }
  return precos;
}

function variantInfo(variantsById, variantId) {
  if (!variantsById) return null;
  if (variantsById instanceof Map) return variantsById.get(variantId) || variantsById.get(String(variantId)) || null;
  return variantsById[variantId] || variantsById[String(variantId)] || null;
}

// Valida o kit contra o catálogo (slug e preço vindos do banco, nunca do
// cliente) e devolve o plano de preços. variantsById: id -> { slug, priceCents }.
export function planKit(items, variantsById) {
  const grupos = kitGroups(items);
  if (grupos === 0) {
    return {
      grupos: 0,
      unidades: 0,
      subtotalKitCentavos: 0,
      descontoCentavos: 0,
      precosUnitarios: [],
    };
  }
  let subtotalKitCentavos = 0;
  for (const item of items || []) {
    if (!isKitItem(item)) continue;
    const info = variantInfo(variantsById, item.variant_id);
    if (!info) fail(400, 'Uma das peças do kit não foi encontrada. Escolha cor e tamanho de novo.');
    if (info.slug !== KIT.slug) {
      fail(400, 'O kit vale só para o short tactel masculino. Tire a peça que não é do kit e tente de novo.');
    }
    const price = Number(info.priceCents);
    if (!Number.isInteger(price) || price < 0) fail(500, 'Não foi possível conferir o preço do kit.');
    subtotalKitCentavos += price * item.quantity;
  }
  const precoKitCentavos = grupos * KIT.precoCentavos;
  if (subtotalKitCentavos <= precoKitCentavos) {
    fail(400, 'O kit não saiu mais barato que as peças separadas. Confira a sacola e tente de novo.');
  }
  return {
    grupos,
    unidades: grupos * KIT.quantidade,
    subtotalKitCentavos,
    descontoCentavos: subtotalKitCentavos - precoKitCentavos,
    precosUnitarios: distributeKitUnitPrices(grupos),
  };
}

// Aplica o preço do kit nas linhas que o RPC criar_pedido devolveu (mesma
// ordem dos itens expandidos enviados). Recalcula o desconto a partir dos
// preços que o banco realmente gravou, para o total fechar exato mesmo se
// o preço mudar entre a validação e a criação do pedido.
export function applyKitPricesToLines(lines, expandedItems) {
  const grupos = kitGroups(expandedItems);
  if (grupos === 0) {
    return { items: lines || [], grupos: 0, subtotalKitCentavos: 0, descontoCentavos: 0, precosUnitarios: [] };
  }
  if (!Array.isArray(lines) || lines.length !== (expandedItems || []).length) {
    fail(500, 'Não foi possível aplicar o preço do kit.');
  }
  const precosUnitarios = distributeKitUnitPrices(grupos);
  let subtotalKitCentavos = 0;
  let unidadeKit = 0;
  const items = lines.map((line, index) => {
    if (!isKitItem(expandedItems[index])) return line;
    subtotalKitCentavos += Number(line.price) * Number(line.quantity);
    const price = precosUnitarios[unidadeKit];
    unidadeKit += 1;
    return { ...line, name: KIT.nome, price };
  });
  const descontoCentavos = subtotalKitCentavos - grupos * KIT.precoCentavos;
  if (descontoCentavos <= 0) fail(500, 'Não foi possível aplicar o preço do kit.');
  return { items, grupos, subtotalKitCentavos, descontoCentavos, precosUnitarios };
}
