// Kit com 3 shorts tactel masculino (oferta registrada pelo dono):
// 3 shorts por R$ 67,90 (individual R$ 31,90). O cliente escolhe o
// tamanho; as cores são alocadas automaticamente entre as cores com
// estoque naquele tamanho, preferindo cores distintas.
// Na sacola o kit é UM item; no frete/checkout ele é expandido nos
// componentes com kit:true (contrato com o servidor).
import { photosFor } from './variants';

export const KIT_QUANTIDADE = 3;
export const KIT_PRECO_CENTAVOS = 6790;
export const KIT_NOME = 'Kit com 3 shorts tactel masculino';

export function ehProdutoShort(product) {
  return Boolean(
    product
    && (product.slug === 'SM01' || product.categoriaSlug === 'shorts'),
  );
}

function variantesDoTamanho(variantes, tamanho) {
  return (variantes || []).filter(
    (variant) => variant.atributos?.Tamanho === tamanho && (variant.estoque || 0) > 0,
  );
}

export function estoqueDoTamanho(variantes, tamanho) {
  return variantesDoTamanho(variantes, tamanho)
    .reduce((sum, variant) => sum + (Number(variant.estoque) || 0), 0);
}

// Aloca 3 unidades do tamanho pedido, uma de cada cor primeiro
// (cores distintas sempre que o estoque permite), depois repete a cor
// com mais estoque. Retorna null se o tamanho tem menos de 3 unidades.
export function alocarKit(variantes, tamanho) {
  const disponiveis = variantesDoTamanho(variantes, tamanho);
  const total = disponiveis.reduce((sum, variant) => sum + variant.estoque, 0);
  if (total < KIT_QUANTIDADE) return null;

  const porCor = new Map();
  for (const variant of disponiveis) {
    const cor = variant.atributos?.Cor || '';
    if (!porCor.has(cor)) porCor.set(cor, []);
    porCor.get(cor).push(variant);
  }
  const cores = [...porCor.entries()]
    .map(([cor, lista]) => ({
      cor,
      lista: lista.slice().sort((a, b) => b.estoque - a.estoque),
      estoque: lista.reduce((sum, variant) => sum + variant.estoque, 0),
    }))
    .sort((a, b) => b.estoque - a.estoque || a.cor.localeCompare(b.cor, 'pt-BR'));

  const componentes = [];
  const alocado = new Map(); // variantId -> quantidade
  let restante = KIT_QUANTIDADE;
  while (restante > 0) {
    let avancou = false;
    for (const { cor, lista } of cores) {
      if (restante <= 0) break;
      const variant = lista.find((item) => (alocado.get(item.id) || 0) < item.estoque);
      if (!variant) continue;
      alocado.set(variant.id, (alocado.get(variant.id) || 0) + 1);
      const existente = componentes.find((item) => item.variantId === variant.id);
      if (existente) existente.quantity += 1;
      else componentes.push({ variantId: variant.id, quantity: 1, cor, tam: tamanho });
      restante -= 1;
      avancou = true;
    }
    if (!avancou) break;
  }
  return restante === 0 ? componentes : null;
}

// Tamanhos do short com total em estoque e se dá para montar o kit.
export function tamanhosKit(product) {
  const tamanhos = product?.valores?.Tamanho?.length
    ? product.valores.Tamanho
    : [...new Set((product?.variantes || []).map((variant) => variant.atributos?.Tamanho).filter(Boolean))];
  return tamanhos.map((tamanho) => {
    const total = estoqueDoTamanho(product?.variantes, tamanho);
    return { tamanho, total, disponivel: total >= KIT_QUANTIDADE };
  });
}

export function kitsPossiveis(product) {
  return tamanhosKit(product).reduce(
    (sum, item) => sum + Math.floor(item.total / KIT_QUANTIDADE),
    0,
  );
}

export function coresDoKit(componentes) {
  return (componentes || [])
    .map((item) => (item.quantity > 1 ? `${item.cor} ×${item.quantity}` : item.cor))
    .filter(Boolean)
    .join(', ');
}

// Item único da sacola (qty travada em 1 por kit).
export function itemKit(product, tamanho) {
  const componentes = alocarKit(product?.variantes, tamanho);
  if (!componentes) return null;
  const primeiraCor = componentes[0]?.cor || '';
  const foto = photosFor(product.imagens, primeiraCor ? { Cor: primeiraCor } : {})[0]
    || product.imagens?.[0];
  return {
    key: `kit-${tamanho}-${componentes.map((item) => item.variantId).join('-')}`,
    kit: true,
    qty: 1,
    max: 1,
    preco: KIT_PRECO_CENTAVOS / 100,
    precoCentavos: KIT_PRECO_CENTAVOS,
    nome: KIT_NOME,
    detalhe: `Tamanho ${tamanho} · cores: ${coresDoKit(componentes)}`,
    imagem: foto?.url || '',
    sku: product.slug,
    componentes,
  };
}

// Expande itens da sacola para o formato de /api/frete e /api/checkout.
// Kit vira seus componentes com kit:true; item normal vira
// {variantId, quantity}. Itens já expandidos (sem componentes) passam
// intactos, então chamar duas vezes não duplica nada.
export function expandirItens(items) {
  const expandidos = [];
  for (const item of items || []) {
    if (item?.kit && Array.isArray(item.componentes) && item.componentes.length) {
      for (const componente of item.componentes) {
        expandidos.push({
          variantId: componente.variantId,
          quantity: componente.quantity,
          kit: true,
        });
      }
    } else if (item?.variantId != null) {
      expandidos.push({
        variantId: item.variantId,
        quantity: item.quantity ?? item.qty ?? 1,
        ...(item.kit ? { kit: true } : {}),
      });
    } else if (item) {
      expandidos.push(item);
    }
  }
  return expandidos;
}
