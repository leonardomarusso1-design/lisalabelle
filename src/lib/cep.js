function texto(value) {
  return String(value || '').trim();
}

/** Preenche rua, bairro, cidade e UF. CEP inexistente ou incompleto não apaga o que já foi digitado. */
export function aplicarCep(atual, data) {
  if (!data || data.erro) return atual;
  const street = texto(data.logradouro);
  const neighborhood = texto(data.bairro);
  const city = texto(data.localidade);
  const state = texto(data.uf).toUpperCase();
  return {
    ...atual,
    street: street || atual.street,
    neighborhood: neighborhood || atual.neighborhood,
    city: city || atual.city,
    state: state || atual.state,
  };
}
