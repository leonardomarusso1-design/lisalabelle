import { getDb, rpcFail } from './db.js';
import { digits, phoneE164BR, safeHttpUrl } from './money.js';
import { checkPayment, createPaymentLink } from './infinitepay.js';
import { decidePaymentAction } from './payment.js';
import { loadSettings } from './settings.js';
import { pickOption, publicOption, quoteFreight } from './shipping.js';
import { KIT, applyKitPricesToLines, expandKitItems, isKitItem, kitGroups, planKit } from './kit.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUS_PUBLICO = {
  pendente: 'Aguardando pagamento',
  pago: 'Pago',
  cancelado: 'Cancelado',
  estornado: 'Estornado',
  enviado: 'Enviado',
};

export function customerFrom(body) {
  const customer = body?.customer || {};
  const address = body?.address || {};
  const name = String(customer.name || '').trim();
  const email = String(customer.email || '').trim().toLowerCase();
  const phone = phoneE164BR(customer.phone);
  const cep = digits(address.cep);
  const street = String(address.street || '').trim();
  const number = String(address.number || '').trim();
  const neighborhood = String(address.neighborhood || '').trim();
  const city = String(address.city || '').trim();
  const state = String(address.state || '').trim().toUpperCase();
  const complement = String(address.complement || '').trim();
  if (name.length < 3) fail(400, 'Informe seu nome completo.');
  if (!EMAIL.test(email)) fail(400, 'Informe um e-mail válido.');
  if (!phone) fail(400, 'Informe um celular com DDD.');
  if (cep.length !== 8) fail(400, 'Informe um CEP válido.');
  if (!street || !number || !neighborhood || !city) fail(400, 'Complete o endereço de entrega.');
  if (!/^[A-Z]{2}$/.test(state)) fail(400, 'Informe a UF com duas letras.');
  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) fail(400, 'Sua sacola está vazia.');
  return {
    customer: { name, email, phone, phone_number: phone },
    address: { cep, street, number, neighborhood, city, state, complement },
    items: items.map((item) => {
      const quantity = Number(item.quantity);
      const variantId = Number(item.variantId ?? item.variant_id);
      if (!Number.isInteger(variantId) || variantId < 1) fail(400, 'Escolha cor e tamanho de novo.');
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) fail(400, 'Confira a quantidade.');
      return { variant_id: variantId, quantity, kit: item.kit === true };
    }),
  };
}

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export function toPublicOrder(order, items) {
  return {
    code: order.code,
    status: order.status,
    statusLabel: STATUS_PUBLICO[order.status] || order.status,
    totalCentavos: order.total_cents,
    subtotalCentavos: order.subtotal_cents,
    freteCentavos: order.freight_cents,
    freteServico: order.freight_service || '',
    freteTransportadora: order.freight_carrier || '',
    freteDias: order.freight_days,
    recibo: order.receipt_url || '',
    aviso: order.attention
      ? 'Recebemos o pagamento. Se a peça não puder ser separada, a loja entra em contato para estorno ou troca.'
      : '',
    itens: (items || []).map((item) => ({
      nome: item.name,
      atributos: item.attributes || {},
      quantidade: item.quantity,
      precoCentavos: item.unit_price_cents,
    })),
  };
}

async function loadOrder(code) {
  const db = getDb();
  const { data: order, error } = await db.from('orders').select('*').eq('code', code).maybeSingle();
  if (error) fail(500, 'Não foi possível carregar o pedido.');
  if (!order) return null;
  const { data: items, error: itemsError } = await db.from('order_items').select('*').eq('order_id', order.id);
  if (itemsError) fail(500, 'Não foi possível carregar o pedido.');
  return { order, items: items || [] };
}

// Confere o kit no banco antes de criar o pedido: toda variante do kit tem
// que ser do produto do kit (slug SM01) e o subtotal das peças tem que ser
// maior que o preço fechado. Também soma a quantidade por variante (kit +
// avulso da mesma cor/tamanho) para não passar do estoque: o RPC confere
// linha a linha, e o kit expandido vira várias linhas de 1 unidade.
async function validateKitInDb(db, items) {
  const ids = [...new Set(items.map((item) => item.variant_id))];
  const { data: rows, error } = await db.from('product_variants')
    .select('id, price_cents, stock, active, products ( slug, price_cents, active )')
    .in('id', ids);
  if (error) fail(500, 'Não foi possível conferir o kit.');
  const byId = new Map();
  for (const row of rows || []) {
    const product = Array.isArray(row.products) ? row.products[0] : row.products;
    byId.set(Number(row.id), {
      slug: product?.slug || '',
      priceCents: row.price_cents ?? product?.price_cents,
      stock: row.stock,
      active: row.active !== false && product?.active !== false,
    });
  }
  const plan = planKit(items, byId);
  const wanted = new Map();
  for (const item of items) {
    wanted.set(item.variant_id, (wanted.get(item.variant_id) || 0) + item.quantity);
  }
  for (const [variantId, quantity] of wanted) {
    const info = byId.get(variantId);
    if (!info) continue; // variante inexistente: o RPC recusa com a mensagem dele
    if (info.active && Number.isInteger(info.stock) && info.stock < quantity) {
      fail(409, 'Uma das variações não tem estoque suficiente.');
    }
  }
  return plan;
}

async function cancelPendingOrder(db, code, attention) {
  await db.from('orders')
    .update({ status: 'cancelado', attention, updated_at: new Date().toISOString() })
    .eq('code', code)
    .eq('status', 'pendente');
}

// Depois do RPC, grava o preço do kit: renomeia as linhas do kit, distribui
// 6790 por grupo entre as unidades e baixa subtotal/total pelo desconto.
// Devolve as linhas já com desconto para a InfinitePay cobrar o mesmo total
// que ficou gravado em orders (marcar_pago compara o valor pago).
async function applyKitDiscount(db, data, expandedItems) {
  const applied = applyKitPricesToLines(data.items, expandedItems);
  if (applied.grupos === 0) {
    return { items: data.items, subtotalCents: data.subtotal_cents, totalCents: data.total_cents };
  }
  const { data: rows, error: rowsError } = await db.from('order_items')
    .select('id, variant_id, quantity, unit_price_cents')
    .eq('order_id', data.order_id)
    .order('id');
  if (rowsError || !rows) fail(500, 'Não foi possível aplicar o preço do kit.');
  const used = new Set();
  let unidadeKit = 0;
  for (let index = 0; index < expandedItems.length; index += 1) {
    if (!isKitItem(expandedItems[index])) continue;
    const line = data.items[index];
    // Linha do kit é sempre 1 unidade; casa com uma linha gravada da mesma
    // variante ainda não usada (avulso igual é intercambiável: mesma cor,
    // mesmo tamanho, mesmo preço de tabela).
    const row = rows.find((candidate) => !used.has(candidate.id)
      && Number(candidate.variant_id) === expandedItems[index].variant_id
      && candidate.quantity === 1
      && candidate.unit_price_cents === line.price)
      || rows.find((candidate) => !used.has(candidate.id)
        && Number(candidate.variant_id) === expandedItems[index].variant_id
        && candidate.quantity === 1);
    if (!row) fail(500, 'Não foi possível aplicar o preço do kit.');
    used.add(row.id);
    const { error: updateError } = await db.from('order_items')
      .update({ name: KIT.nome, unit_price_cents: applied.precosUnitarios[unidadeKit] })
      .eq('id', row.id)
      .eq('order_id', data.order_id);
    if (updateError) fail(500, 'Não foi possível aplicar o preço do kit.');
    unidadeKit += 1;
  }
  const subtotalCents = data.subtotal_cents - applied.descontoCentavos;
  const totalCents = data.total_cents - applied.descontoCentavos;
  const somaLinhas = applied.items.reduce((sum, line) => sum + line.price * line.quantity, 0);
  if (somaLinhas !== subtotalCents || totalCents !== subtotalCents + data.freight_cents) {
    fail(500, 'Não foi possível aplicar o preço do kit.');
  }
  const { error: orderError } = await db.from('orders')
    .update({ subtotal_cents: subtotalCents, total_cents: totalCents, updated_at: new Date().toISOString() })
    .eq('id', data.order_id)
    .eq('status', 'pendente');
  if (orderError) fail(500, 'Não foi possível aplicar o preço do kit.');
  return { items: applied.items, subtotalCents, totalCents };
}

export async function createCheckout(body) {
  const settings = await loadSettings();
  if (!settings.pagamentoConfigurado) fail(503, 'O pagamento ainda não foi configurado pela loja.');
  const draft = customerFrom(body);
  const grupos = kitGroups(draft.items);
  const db = getDb();
  if (grupos > 0) {
    if (!db) fail(503, 'A loja ainda não está conectada ao banco.');
    await validateKitInDb(db, draft.items);
  }
  // Frete cotado pelas peças normais (3 unidades do kit): a flag kit não vai
  // para a cotação, igual ao /api/frete, que ignora a flag se ela vier.
  const quote = await quoteFreight({
    cep: draft.address.cep,
    items: draft.items.map((item) => ({ variantId: item.variant_id, quantity: item.quantity })),
  }, { settings });
  const chosen = pickOption(quote.opcoes, body?.frete?.servicoId ?? body?.frete?.id);
  if (!chosen) fail(400, quote.erro || 'Escolha uma opção de frete para continuar.');
  const expandedItems = expandKitItems(draft.items);
  const { data, error } = await db.rpc('criar_pedido', {
    payload: {
      customer: draft.customer,
      address: draft.address,
      items: expandedItems.map((item) => ({ variant_id: item.variant_id, quantity: item.quantity })),
      freight_cents: chosen.precoCentavos,
    },
  });
  if (error) throw rpcFail(error);
  let priced;
  try {
    priced = await applyKitDiscount(db, data, expandedItems);
  } catch (err) {
    await cancelPendingOrder(db, data.code, 'O preço do kit não foi gravado no pedido.');
    throw err;
  }
  const { error: freightError } = await db.from('orders').update({
    freight_service: chosen.servico,
    freight_carrier: chosen.transportadora || '',
    freight_days: chosen.prazoDias,
    freight_service_id: chosen.serviceId,
    freight_packages: chosen.pacotes || [],
    updated_at: new Date().toISOString(),
  }).eq('id', data.order_id);
  if (freightError) {
    await cancelPendingOrder(db, data.code, 'O frete não foi gravado no pedido.');
    fail(500, 'Não foi possível registrar o frete do pedido.');
  }
  try {
    const url = await createPaymentLink({
      order: {
        ...data,
        items: priced.items,
        subtotal_cents: priced.subtotalCents,
        total_cents: priced.totalCents,
        freight_service: chosen.servico,
      },
      siteUrl: settings.siteUrl,
      customer: draft.customer,
      address: draft.address,
    });
    await db.from('orders').update({ infinitepay_url: url, updated_at: new Date().toISOString() }).eq('id', data.order_id);
    return {
      url,
      code: data.code,
      totalCentavos: priced.totalCents,
      freteCentavos: data.freight_cents,
      fretePublicado: true,
      frete: publicOption(chosen),
    };
  } catch (err) {
    await cancelPendingOrder(db, data.code, 'A InfinitePay não gerou o link.');
    throw err;
  }
}

export async function confirmPayment({ orderNsu, transactionNsu, slug, event, captureMethod, receiptUrl }) {
  const recibo = safeHttpUrl(receiptUrl).startsWith('https://') ? safeHttpUrl(receiptUrl) : '';
  const check = await checkPayment({ orderNsu, transactionNsu, slug });
  const action = decidePaymentAction(event, check);
  const db = getDb();
  if (action === 'pay') {
    const { error } = await db.rpc('marcar_pago', {
      p_code: orderNsu,
      p_slug: slug || check.slug || '',
      p_txn: transactionNsu || '',
      p_method: captureMethod || check.capture_method || '',
      p_receipt: recibo,
      p_amount: Number.isInteger(check.amount) ? check.amount : null,
    });
    if (error) throw rpcFail(error);
  } else if (action === 'refund') {
    const { error } = await db.rpc('estornar_pedido', { p_code: orderNsu });
    if (error) throw rpcFail(error);
  } else if (action === 'cancel') {
    await db.from('orders')
      .update({ status: 'cancelado', updated_at: new Date().toISOString() })
      .eq('code', orderNsu)
      .eq('status', 'pendente')
      .eq('stock_applied', false);
  }
  return loadOrder(orderNsu);
}

export async function publicOrder(code) {
  const loaded = await loadOrder(code);
  if (!loaded) return null;
  return toPublicOrder(loaded.order, loaded.items);
}

export { loadOrder };
