import { getDb, rpcFail } from './db.js';
import { digits, phoneE164BR, safeHttpUrl } from './money.js';
import { checkPayment, createPaymentLink } from './infinitepay.js';
import { decidePaymentAction } from './payment.js';
import { loadSettings } from './settings.js';
import { pickOption, publicOption, quoteFreight } from './shipping.js';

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
      return { variant_id: variantId, quantity };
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

export async function createCheckout(body) {
  const settings = await loadSettings();
  if (!settings.pagamentoConfigurado) fail(503, 'O pagamento ainda não foi configurado pela loja.');
  const draft = customerFrom(body);
  const quote = await quoteFreight({
    cep: draft.address.cep,
    items: draft.items.map((item) => ({ variantId: item.variant_id, quantity: item.quantity })),
  }, { settings });
  const chosen = pickOption(quote.opcoes, body?.frete?.servicoId ?? body?.frete?.id);
  if (!chosen) fail(400, quote.erro || 'Escolha uma opção de frete para continuar.');
  const db = getDb();
  const { data, error } = await db.rpc('criar_pedido', {
    payload: {
      customer: draft.customer,
      address: draft.address,
      items: draft.items,
      freight_cents: chosen.precoCentavos,
    },
  });
  if (error) throw rpcFail(error);
  const { error: freightError } = await db.from('orders').update({
    freight_service: chosen.servico,
    freight_carrier: chosen.transportadora || '',
    freight_days: chosen.prazoDias,
    freight_service_id: chosen.serviceId,
    freight_packages: chosen.pacotes || [],
    updated_at: new Date().toISOString(),
  }).eq('id', data.order_id);
  if (freightError) {
    await db.from('orders')
      .update({ status: 'cancelado', attention: 'O frete não foi gravado no pedido.', updated_at: new Date().toISOString() })
      .eq('code', data.code)
      .eq('status', 'pendente');
    fail(500, 'Não foi possível registrar o frete do pedido.');
  }
  try {
    const url = await createPaymentLink({
      order: { ...data, freight_service: chosen.servico },
      siteUrl: settings.siteUrl,
      customer: draft.customer,
      address: draft.address,
    });
    await db.from('orders').update({ infinitepay_url: url, updated_at: new Date().toISOString() }).eq('id', data.order_id);
    return {
      url,
      code: data.code,
      totalCentavos: data.total_cents,
      freteCentavos: data.freight_cents,
      fretePublicado: true,
      frete: publicOption(chosen),
    };
  } catch (err) {
    await db.from('orders')
      .update({ status: 'cancelado', attention: 'A InfinitePay não gerou o link.', updated_at: new Date().toISOString() })
      .eq('code', data.code)
      .eq('status', 'pendente');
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
