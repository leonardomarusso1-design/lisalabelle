import { describeLine, gatewayMessage } from './payment.js';

export function cleanHandle(value) {
  return String(value || '').trim().replace(/^\$/, '').replace(/\s/g, '');
}

export function buildLinkBody({ handle, order, siteUrl, customer, address, apiKey }) {
  const items = (order.items || []).map((item) => ({
    quantity: item.quantity,
    price: item.price,
    description: describeLine(item).slice(0, 180),
  }));
  if (order.freight_cents > 0) {
    const servico = String(order.freight_service || '').trim();
    const description = servico ? `Frete - ${servico}` : 'Frete';
    items.push({ quantity: 1, price: order.freight_cents, description: description.slice(0, 180) });
  }
  const body = {
    handle,
    order_nsu: order.code,
    redirect_url: `${siteUrl}/pedido/retorno`,
    webhook: {
      url: `${siteUrl}/api/webhooks/infinitepay`,
      events: ['paid', 'canceled', 'refunded', 'payment_failed'],
    },
    customer: {
      name: customer.name,
      email: customer.email,
      phone_number: customer.phone_number,
    },
    address: {
      cep: address.cep,
      street: address.street,
      number: address.number,
      neighborhood: address.neighborhood,
      city: address.city,
      state: address.state,
      complement: address.complement || '',
    },
    items,
  };
  if (apiKey) {
    const until = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    body.options = { single_payment: true, valid_until: until };
  }
  return body;
}

export async function createPaymentLink({ order, siteUrl, customer, address }) {
  const handle = cleanHandle(process.env.INFINITEPAY_HANDLE);
  const apiKey = String(process.env.INFINITEPAY_API_KEY || '').trim();
  if (!handle || !siteUrl) {
    const err = new Error('O pagamento ainda não foi configurado.');
    err.status = 503;
    throw err;
  }
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (apiKey) headers['X-Api-Key'] = apiKey;
  const response = await fetch('https://api.checkout.infinitepay.io/links', {
    method: 'POST',
    headers,
    body: JSON.stringify(buildLinkBody({ handle, order, siteUrl, customer, address, apiKey: Boolean(apiKey) })),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.url) {
    const err = new Error(gatewayMessage(data));
    err.status = 502;
    throw err;
  }
  return String(data.url);
}

export async function checkPayment({ orderNsu, transactionNsu, slug }) {
  const handle = cleanHandle(process.env.INFINITEPAY_HANDLE);
  const apiKey = String(process.env.INFINITEPAY_API_KEY || '').trim();
  if (!handle || !orderNsu || !transactionNsu || !slug) {
    const err = new Error('Ainda não dá para confirmar este pagamento.');
    err.status = 400;
    throw err;
  }
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (apiKey) headers['X-Api-Key'] = apiKey;
  const response = await fetch('https://api.checkout.infinitepay.io/payment_check', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      handle,
      order_nsu: orderNsu,
      transaction_nsu: transactionNsu,
      slug,
    }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const err = new Error('A InfinitePay ainda não confirmou este pagamento.');
    err.status = 400;
    throw err;
  }
  return data;
}
