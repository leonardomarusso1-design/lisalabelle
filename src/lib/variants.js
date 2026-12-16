export function isValueAvailable(variantes, opcoes, selecionado, opcao, valor) {
  return (variantes || []).some((variant) => {
    if ((variant.estoque || 0) <= 0) return false;
    if ((variant.atributos?.[opcao] || '') !== valor) return false;
    return (opcoes || []).every((nome) => {
      if (nome === opcao) return true;
      const chosen = selecionado?.[nome];
      if (!chosen) return true;
      return (variant.atributos?.[nome] || '') === chosen;
    });
  });
}

export function findVariant(variantes, opcoes, selecionado) {
  const list = variantes || [];
  if (!opcoes?.length) return list.find((variant) => (variant.estoque || 0) > 0) || null;
  if (opcoes.some((nome) => !selecionado?.[nome])) return null;
  return list.find((variant) => opcoes.every((nome) => (variant.atributos?.[nome] || '') === selecionado[nome])) || null;
}

export function photosFor(imagens, selecionado) {
  const list = (imagens || []).slice().sort((a, b) => (a.posicao || 0) - (b.posicao || 0));
  if (!list.length) return list;
  // Só a cor filtra foto; tamanho nunca esconde a galeria.
  const cor = selecionado?.Cor;
  if (cor) {
    const daCor = list.filter((img) => img.cor === cor);
    if (daCor.length) return daCor;
    const genericas = list.filter((img) => !img.cor);
    // Sem foto da cor nem genérica: galeria mostra "Sem foto publicada".
    // Foto de outra cor nunca substitui a cor escolhida.
    return genericas;
  }
  const values = Object.values(selecionado || {}).filter(Boolean);
  if (!values.length) return list;
  const specific = list.filter((img) => img.cor && values.includes(img.cor));
  if (specific.length) return specific;
  const generic = list.filter((img) => !img.cor);
  return generic;
}

export function describeAttributes(atributos, opcoes) {
  const keys = opcoes?.length ? opcoes : Object.keys(atributos || {});
  return keys.map((key) => atributos?.[key]).filter(Boolean).join(' · ');
}

export function totalStock(product) {
  return (product?.variantes || []).reduce((sum, variant) => sum + (Number(variant.estoque) || 0), 0);
}
