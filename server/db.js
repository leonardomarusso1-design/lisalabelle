import { createClient } from '@supabase/supabase-js';

let client;

export function isDbConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getDb() {
  if (!isDbConfigured()) return null;
  if (!client) {
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export function rpcFail(error) {
  const msg = String(error?.message || '');
  if (/estoque insuficiente/i.test(msg)) {
    const err = new Error('Uma das variações não tem estoque suficiente.');
    err.status = 409;
    return err;
  }
  if (/indisponivel/i.test(msg)) {
    const err = new Error('Essa variação não está à venda.');
    err.status = 409;
    return err;
  }
  if (/dados incompletos|sacola vazia|quantidade|frete invalido/i.test(msg)) {
    const err = new Error('Confira os dados do pedido.');
    err.status = 400;
    return err;
  }
  const err = new Error('Não foi possível registrar o pedido.');
  err.status = 500;
  return err;
}
