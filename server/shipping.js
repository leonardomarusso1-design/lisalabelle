import { getDb } from './db.js';
import { digits } from './money.js';
import { loadSettings } from './settings.js';

export const CALC_URL = 'https://melhorenvio.com.br/api/v2/me/shipment/calculate';
export const CART_URL = 'https://melhorenvio.com.br/api/v2/me/cart';

const PLACEHOLDER_EMAIL = 'loja@lisalabelle.vercel.app';

const PACKAGES = {
  shorts: { weight: 0.3, height: 4, width: 25, length: 30 },
  camisolas: { weight: 0.3, height: 4, width: 25, length: 30 },
  joias: { weight: 0.1, height: 2, width: 11, length: 16 },
  outro: { weight: 0.3, height: 2, width: 11, length: 16 },
};

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export function userAgent(email) {
  const contact = String(email || '').trim() || PLACEHOLDER_EMAIL;
  return `Lisa La Belle (${contact})`;
}

export function reaisStringToCents(value) {
  const raw = String(value ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const [reais, frac = ''] = raw.split('.');
  const cents = Number(reais) * 100 + Number(frac.padEnd(2, '0').slice(0, 2));
  return Number.isSafeInteger(cents) ? cents : null;
}

export function centsToReais(cents) {
  const n = Math.trunc(Number(cents) || 0);
  return (n / 100).toFixed(2);
}

export function categoryKind(name, slug) {
  const key = `${slug || ''} ${name || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (/bijuter|joia/.test(key)) return 'joias';
  if (/camisola/.test(key)) return 'camisolas';
  if (/short/.test(key)) return 'shorts';
  return 'outro';
}

function positive(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function packageFor(product, categoryName, categorySlug) {
  const defaults = PACKAGES[categoryKind(categoryName, categorySlug)];
  return {
    weight: positive(product?.weight_kg) ?? defaults.weight,
    height: positive(product?.height_cm) ?? defaults.height,
    width: positive(product?.width_cm) ?? defaults.width,
    length: positive(product?.length_cm) ?? defaults.length,
  };
}

export function normalizePackages(packages) {
  if (!Array.isArray(packages)) return [];
  const out = [];
  for (const pack of packages) {
    const dims = pack?.dimensions || pack || {};
    const height = positive(dims.height);
    const width = positive(dims.width);
    const length = positive(dims.length);
    const weight = positive(pack?.weight ?? dims.weight);
    if (!height || !width || !length || !weight) continue;
    out.push({ height, width, length, weight });
  }
  return out;
}

function deliveryDays(item) {
  const raw = item?.custom_delivery_time ?? item?.delivery_time;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) return null;
  return n;
}

export function parseQuotes(payload) {
  const list = Array.isArray(payload) ? payload : [];
  const options = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    if (item.error) continue;
    const cents = reaisStringToCents(item.custom_price ?? item.price);
    const id = item.id;
    if (cents == null || id == null || id === '') continue;
    const serviceId = Number(id);
    options.push({
      id: String(id),
      serviceId: Number.isInteger(serviceId) && serviceId > 0 ? serviceId : null,
      transportadora: String(item.company?.name || '').trim(),
      servico: String(item.name || '').trim() || 'Envio',
      precoCentavos: cents,
      prazoDias: deliveryDays(item),
      pacotes: normalizePackages(item.packages),
      gratis: false,
    });
  }
  options.sort((a, b) => a.precoCentavos - b.precoCentavos || (a.prazoDias ?? 999) - (b.prazoDias ?? 999));
  return options;
}

export function applyFreeShipping(options, subtotalCents, minCents) {
  if (minCents == null || subtotalCents < minCents) return options;
  return options.map((option) => ({ ...option, precoCentavos: 0, gratis: true }));
}

export function fixedFreightOption(cents) {
  if (!Number.isInteger(cents) || cents < 0) return null;
  return {
    id: 'fixo',
    serviceId: null,
    transportadora: 'Lisa La Belle',
    servico: cents === 0 ? 'Frete grátis' : 'Frete da loja',
    precoCentavos: cents,
    prazoDias: null,
    pacotes: [],
    gratis: cents === 0,
    fixo: true,
  };
}

export function freeShippingOption() {
  return {
    id: 'gratis',
    serviceId: null,
    transportadora: 'Lisa La Belle',
    servico: 'Frete grátis',
    precoCentavos: 0,
    prazoDias: null,
    pacotes: [],
    gratis: true,
  };
}

export function pickOption(options, serviceId) {
  const id = String(serviceId ?? '').trim();
  if (!id) return null;
  return (options || []).find((option) => option.id === id) || null;
}

export function publicOption(option) {
  return {
    id: option.id,
    transportadora: option.transportadora,
    servico: option.servico,
    precoCentavos: option.precoCentavos,
    prazoDias: option.prazoDias,
    gratis: Boolean(option.gratis),
  };
}

const UNAVAILABLE = 'Não foi possível calcular o frete agora. A compra só segue quando houver uma opção de envio.';

export function fallbackQuote({ subtotalCents, freeMinCents, fixedCents }) {
  if (freeMinCents != null && subtotalCents >= freeMinCents) {
    return {
      opcoes: [freeShippingOption()],
      aviso: 'A cotação das transportadoras não está disponível. O frete grátis desta compra foi aplicado.',
      erro: '',
    };
  }
  const fixed = fixedFreightOption(fixedCents);
  if (fixed) {
    return {
      opcoes: [fixed],
      aviso: fixed.precoCentavos === 0
        ? 'A cotação das transportadoras não está disponível. A loja publicou frete grátis para este caso.'
        : 'A cotação das transportadoras não está disponível. O frete publicado pela loja foi aplicado.',
      erro: '',
    };
  }
  return { opcoes: [], aviso: '', erro: UNAVAILABLE };
}

export function needsSeparateVolumes(carrier, serviceId) {
  if (Number(serviceId) === 27) return true;
  return /correios|j\s*&?\s*t|loggi/i.test(String(carrier || ''));
}

export function buildCalculateBody(lines, originCep, destinationCep) {
  return {
    from: { postal_code: digits(originCep) },
    to: { postal_code: digits(destinationCep) },
    products: lines.map((line) => ({
      id: String(line.id),
      width: line.box.width,
      height: line.box.height,
      length: line.box.length,
      weight: line.box.weight,
      insurance_value: Number(centsToReais(line.unitCents)),
      quantity: line.quantity,
    })),
  };
}

export async function computeQuote({ lines, subtotalCents, cep, settings, fetchImpl, token, originCep, email }) {
  const resolvedToken = token != null ? String(token).trim() : String(process.env.MELHOR_ENVIO_TOKEN || '').trim();
  const origin = digits(originCep != null ? originCep : (process.env.MELHOR_ENVIO_ORIGIN_CEP || settings?.cepOrigem || ''));
  const freeMin = settings?.freteGratisAPartirCentavos ?? null;
  const fixed = settings?.freteCentavos ?? null;
  const fallback = () => fallbackQuote({ subtotalCents, freeMinCents: freeMin, fixedCents: fixed });

  if (!resolvedToken || origin.length !== 8) return fallback();

  try {
    const response = await fetchImpl(CALC_URL, {
      method: 'POST',
      headers: meHeaders(resolvedToken, email),
      body: JSON.stringify(buildCalculateBody(lines, origin, cep)),
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(data)) return fallback();
    const parsed = parseQuotes(data);
    if (!parsed.length) return fallback();
    return { opcoes: applyFreeShipping(parsed, subtotalCents, freeMin), aviso: '', erro: '' };
  } catch {
    return fallback();
  }
}

function meHeaders(token, email) {
  const contact = email != null ? email : process.env.STORE_EMAIL;
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    'User-Agent': userAgent(contact),
  };
}

function categoryOf(product) {
  const cat = product?.categories;
  if (Array.isArray(cat)) return cat[0] || {};
  return cat || {};
}

async function loadLines(items, db) {
  const raw = Array.isArray(items) ? items : [];
  if (!raw.length || raw.length > 30) fail(400, 'Informe as peças para calcular o frete.');
  const byVariant = new Map();
  const byProduct = new Map();
  for (const item of raw) {
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) fail(400, 'Confira a quantidade.');
    const variantId = Number(item.variantId ?? item.variant_id);
    const productId = Number(item.productId ?? item.product_id);
    if (Number.isInteger(variantId) && variantId > 0) {
      byVariant.set(variantId, (byVariant.get(variantId) || 0) + quantity);
    } else if (Number.isInteger(productId) && productId > 0) {
      byProduct.set(productId, (byProduct.get(productId) || 0) + quantity);
    } else {
      fail(400, 'Não foi possível identificar a peça.');
    }
  }

  const lines = [];
  if (byVariant.size) {
    const { data, error } = await db.from('product_variants').select(`
      id, price_cents, active,
      products ( id, price_cents, active, weight_kg, height_cm, width_cm, length_cm,
        categories ( name, slug ) )
    `).in('id', [...byVariant.keys()]);
    if (error) fail(500, 'Não foi possível calcular o frete.');
    const found = new Map((data || []).map((row) => [Number(row.id), row]));
    for (const [id, quantity] of byVariant) {
      const row = found.get(id);
      const product = row?.products;
      if (!row || row.active === false || !product || product.active === false) {
        fail(400, 'Uma das peças não está à venda.');
      }
      const cat = categoryOf(product);
      lines.push({
        id: `v${id}`,
        quantity,
        unitCents: row.price_cents ?? product.price_cents,
        box: packageFor(product, cat.name, cat.slug),
      });
    }
  }
  if (byProduct.size) {
    const { data, error } = await db.from('products').select(`
      id, price_cents, active, weight_kg, height_cm, width_cm, length_cm,
      categories ( name, slug )
    `).in('id', [...byProduct.keys()]);
    if (error) fail(500, 'Não foi possível calcular o frete.');
    const found = new Map((data || []).map((row) => [Number(row.id), row]));
    for (const [id, quantity] of byProduct) {
      const product = found.get(id);
      if (!product || product.active === false) fail(400, 'Uma das peças não está à venda.');
      const cat = categoryOf(product);
      lines.push({
        id: `p${id}`,
        quantity,
        unitCents: product.price_cents,
        box: packageFor(product, cat.name, cat.slug),
      });
    }
  }
  return lines;
}

export async function quoteFreight(body, deps = {}) {
  const cep = digits(body?.cep);
  if (cep.length !== 8) fail(400, 'Informe um CEP com 8 números.');
  const db = deps.db || getDb();
  if (!db) fail(503, 'A loja ainda não está conectada ao banco.');
  const lines = await loadLines(body?.items, db);
  const subtotalCents = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  const settings = deps.settings || await loadSettings();
  return computeQuote({
    lines,
    subtotalCents,
    cep,
    settings,
    fetchImpl: deps.fetch || fetch,
    token: deps.token,
    originCep: deps.originCep,
    email: deps.email,
  });
}

export function phoneForMelhorEnvio(value) {
  let d = digits(value);
  if (d.startsWith('55') && d.length > 11) d = d.slice(2);
  return d;
}

export function documentFields(raw) {
  const doc = digits(raw);
  if (doc.length === 14) return { company_document: doc };
  if (doc.length === 11) return { document: doc };
  return {};
}

function firstFilled(values) {
  for (const value of values) {
    const text = String(value || '').trim();
    if (text) return text;
  }
  return '';
}

export function resolveSender(settings = {}, env = process.env) {
  const postal = digits(env.MELHOR_ENVIO_ORIGIN_CEP) || digits(settings.cepOrigem) || digits(env.STORE_SENDER_CEP);
  return {
    name: firstFilled([settings.remetenteNome, env.STORE_SENDER_NAME]),
    phone: firstFilled([settings.remetenteTelefone, env.STORE_SENDER_PHONE, settings.whatsapp, env.STORE_WHATSAPP]),
    email: firstFilled([settings.remetenteEmail, env.STORE_SENDER_EMAIL, env.STORE_EMAIL, settings.email]),
    document: firstFilled([settings.remetenteDocumento, env.STORE_SENDER_DOCUMENT, digits(settings.cnpj)]),
    address: firstFilled([settings.remetenteEndereco, env.STORE_SENDER_ADDRESS]),
    number: firstFilled([settings.remetenteNumero, env.STORE_SENDER_NUMBER]),
    complement: firstFilled([settings.remetenteComplemento, env.STORE_SENDER_COMPLEMENT]),
    district: firstFilled([settings.remetenteBairro, env.STORE_SENDER_DISTRICT]),
    city: firstFilled([settings.remetenteCidade, env.STORE_SENDER_CITY]),
    state: firstFilled([settings.remetenteUf, env.STORE_SENDER_STATE]).toUpperCase(),
    postalCode: postal,
  };
}

export function senderProblems(sender) {
  const missing = [];
  if (!sender.name) missing.push('nome');
  if (phoneForMelhorEnvio(sender.phone).length < 10) missing.push('telefone');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender.email || '')) missing.push('e-mail');
  if (!sender.address) missing.push('rua');
  if (!sender.number) missing.push('número');
  if (!sender.district) missing.push('bairro');
  if (!sender.city) missing.push('cidade');
  if (!/^[A-Z]{2}$/.test(sender.state || '')) missing.push('UF');
  if (digits(sender.postalCode).length !== 8) missing.push('CEP');
  return missing;
}

export function buildFromAddress(sender) {
  return {
    name: sender.name,
    email: sender.email,
    phone: phoneForMelhorEnvio(sender.phone),
    ...documentFields(sender.document),
    state_register: 'ISENTO',
    address: sender.address,
    complement: sender.complement || '',
    number: String(sender.number),
    district: sender.district,
    city: sender.city,
    postal_code: digits(sender.postalCode),
    state_abbr: sender.state,
  };
}

export function buildToAddress(order) {
  const address = order.address || {};
  return {
    name: order.customer_name,
    email: order.customer_email,
    phone: phoneForMelhorEnvio(order.customer_phone),
    state_register: 'ISENTO',
    address: address.street || '',
    complement: address.complement || '',
    number: String(address.number || ''),
    district: address.neighborhood || '',
    city: address.city || '',
    postal_code: digits(address.cep),
    state_abbr: String(address.state || '').toUpperCase(),
    country_id: 'BR',
  };
}

export function declarationProducts(items) {
  return (items || []).map((item) => {
    const attrs = Object.values(item.attributes || {}).filter(Boolean).join(' · ');
    const name = attrs ? `${item.name} - ${attrs}` : item.name;
    return {
      name: String(name).slice(0, 255),
      quantity: String(item.quantity),
      unitary_value: centsToReais(item.unit_price_cents),
    };
  });
}

function mergeUnits(units) {
  const map = new Map();
  for (const unit of units) {
    const key = `${unit.name}|${unit.unitary_value}`;
    const current = map.get(key);
    if (!current) map.set(key, { ...unit, quantity: 1 });
    else current.quantity += 1;
  }
  return [...map.values()].map((item) => ({ ...item, quantity: String(item.quantity) }));
}

export function splitProducts(products, parts) {
  const units = [];
  for (const product of products) {
    const qty = Number(product.quantity) || 1;
    for (let i = 0; i < qty; i += 1) units.push({ ...product, quantity: '1' });
  }
  const groups = Array.from({ length: parts }, () => []);
  units.forEach((unit, index) => groups[index % parts].push(unit));
  return groups.map((group) => mergeUnits(group));
}

export function buildCartBody({ serviceId, from, to, products, volumes, insuranceCents, orderCode, siteUrl }) {
  return {
    service: Number(serviceId),
    from,
    to,
    products,
    volumes,
    options: {
      platform: 'Lisa La Belle',
      reminder: String(orderCode || ''),
      insurance_value: Number(centsToReais(insuranceCents)),
      receipt: false,
      own_hand: false,
      reverse: false,
      non_commercial: true,
      tags: [{ tag: String(orderCode || ''), url: siteUrl ? `${siteUrl}/pedido/${orderCode}` : null }],
    },
  };
}

export function planCartCalls({ carrier, serviceId, packages, products, subtotalCents, from, to, orderCode, siteUrl }) {
  const volumes = normalizePackages(packages);
  if (!volumes.length) fail(400, 'Este pedido não tem as medidas do pacote.');
  const separate = volumes.length > 1 && needsSeparateVolumes(carrier, serviceId);
  if (!separate) {
    return [buildCartBody({
      serviceId, from, to, products, volumes, insuranceCents: subtotalCents, orderCode, siteUrl,
    })];
  }
  const groups = splitProducts(products, volumes.length);
  return volumes.map((volume, index) => {
    const group = groups[index]?.length ? groups[index] : products.slice(0, 1);
    const insurance = group.reduce((sum, item) => sum + reaisStringToCents(item.unitary_value) * Number(item.quantity), 0);
    return buildCartBody({
      serviceId,
      from,
      to,
      products: group,
      volumes: [volume],
      insuranceCents: insurance,
      orderCode: `${orderCode}-${index + 1}`,
      siteUrl,
    });
  });
}

export function formatMeError(data, status) {
  const parts = [];
  if (data && data.errors && typeof data.errors === 'object') {
    for (const [field, msgs] of Object.entries(data.errors)) {
      const text = Array.isArray(msgs) ? msgs.map(String).join(' ') : String(msgs || '');
      if (text) parts.push(`${field}: ${text}`);
    }
  }
  if (!parts.length && data?.message) parts.push(String(data.message));
  if (!parts.length && typeof data?.error === 'string') parts.push(data.error);
  const raw = parts.join(' ').replace(/bearer\s+\S+/ig, '').slice(0, 800).trim();
  if (!raw) return `O Melhor Envio recusou o envio (${status}).`;
  return raw;
}

export async function postCart(body, { fetchImpl, token, email }) {
  const response = await fetchImpl(CART_URL, {
    method: 'POST',
    headers: meHeaders(token, email),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.id) {
    fail(422, formatMeError(data, response.status));
  }
  return String(data.id);
}

function volumesFor(order, items) {
  const stored = normalizePackages(order.freight_packages);
  if (stored.length) return stored;
  return (items || []).map((item) => {
    const product = item.products || {};
    const cat = categoryOf(product);
    const box = packageFor(product, cat.name, cat.slug);
    const weight = Math.round(box.weight * Number(item.quantity) * 1000) / 1000;
    return { ...box, weight };
  });
}

export async function sendOrderToCart(code, deps = {}) {
  const db = deps.db || getDb();
  if (!db) fail(503, 'A loja ainda não está conectada ao banco.');
  const token = String(deps.token != null ? deps.token : process.env.MELHOR_ENVIO_TOKEN || '').trim();
  if (!token) fail(503, 'O token do Melhor Envio não está configurado.');

  const { data: order, error } = await db.from('orders').select('*').eq('code', code).maybeSingle();
  if (error) fail(500, 'Não foi possível carregar o pedido.');
  if (!order) fail(404, 'Pedido não encontrado.');
  if (order.status !== 'pago') fail(409, 'Só um pedido pago pode ir para o carrinho do Melhor Envio.');

  const idsAtuais = Array.isArray(order.melhor_envio_cart_ids) ? order.melhor_envio_cart_ids : [];
  if (order.melhor_envio_cart_id || idsAtuais.length) {
    fail(409, 'Este pedido já está no carrinho do Melhor Envio.');
  }
  if (order.shipping_status === 'no carrinho do Melhor Envio') {
    fail(409, 'Este pedido já está no carrinho do Melhor Envio.');
  }
  const expected = order.shipping_status || '';
  if (expected === 'enviando') {
    const age = Date.now() - new Date(order.updated_at || 0).getTime();
    if (age < 120000) fail(409, 'Este pedido já está sendo enviado ao Melhor Envio.');
  }
  if (!order.freight_service_id) {
    fail(400, 'Este pedido não tem um serviço do Melhor Envio. O frete foi grátis ou um valor fixo, sem cotação.');
  }

  const now = new Date().toISOString();
  const { data: locked, error: lockError } = await db.from('orders')
    .update({ shipping_status: 'enviando', updated_at: now })
    .eq('id', order.id)
    .eq('status', 'pago')
    .is('melhor_envio_cart_id', null)
    .eq('shipping_status', expected)
    .select('id');
  if (lockError || !locked?.length) fail(409, 'Este pedido já está sendo enviado ao Melhor Envio.');

  const release = async () => {
    await db.from('orders')
      .update({ shipping_status: '', updated_at: new Date().toISOString() })
      .eq('id', order.id)
      .eq('shipping_status', 'enviando')
      .is('melhor_envio_cart_id', null);
  };

  try {
    const settings = deps.settings || await loadSettings();
    const sender = resolveSender(settings, deps.env || process.env);
    const missing = senderProblems(sender);
    if (missing.length) {
      fail(400, `Preencha os dados de quem envia: ${missing.join(', ')}. Eles ficam em Dados da loja ou nas variáveis da Vercel.`);
    }
    const { data: items, error: itemsError } = await db.from('order_items').select(`
      name, attributes, quantity, unit_price_cents,
      products ( weight_kg, height_cm, width_cm, length_cm, categories ( name, slug ) )
    `).eq('order_id', order.id);
    if (itemsError) fail(500, 'Não foi possível carregar as peças do pedido.');

    const products = declarationProducts(items);
    const calls = planCartCalls({
      carrier: order.freight_carrier,
      serviceId: order.freight_service_id,
      packages: volumesFor(order, items),
      products,
      subtotalCents: order.subtotal_cents,
      from: buildFromAddress(sender),
      to: buildToAddress(order),
      orderCode: order.code,
      siteUrl: settings.siteUrl,
    });

    const fetchImpl = deps.fetch || fetch;
    const email = deps.email != null ? deps.email : process.env.STORE_EMAIL;
    const ids = [];
    try {
      for (const body of calls) {
        ids.push(await postCart(body, { fetchImpl, token, email }));
      }
    } catch (err) {
      if (!ids.length) throw err;
      await db.from('orders').update({
        melhor_envio_cart_id: ids[0],
        melhor_envio_cart_ids: ids,
        shipping_status: 'no carrinho do Melhor Envio',
        updated_at: new Date().toISOString(),
      }).eq('id', order.id);
      fail(422, `${err.message} Parte dos volumes já entrou no carrinho. Abra o Melhor Envio e confira antes de criar outra etiqueta.`);
    }

    const { error: saveError } = await db.from('orders').update({
      melhor_envio_cart_id: ids[0],
      melhor_envio_cart_ids: ids,
      shipping_status: 'no carrinho do Melhor Envio',
      updated_at: new Date().toISOString(),
    }).eq('id', order.id);
    if (saveError) fail(500, 'O item entrou no carrinho, mas a loja não gravou o código. Confira em melhorenvio.com.br/carrinho.');

    return {
      ok: true,
      ids,
      status: 'no carrinho do Melhor Envio',
      mensagem: 'Pedido colocado no carrinho do Melhor Envio. O pagamento da etiqueta continua no site do Melhor Envio.',
      carrinho: 'https://melhorenvio.com.br/carrinho',
    };
  } catch (err) {
    if (!err.status || err.status >= 500) await release();
    else if (err.status !== 422 || !String(err.message).includes('Parte dos volumes')) await release();
    throw err;
  }
}
