import { randomUUID } from 'node:crypto';
import { getDb } from './db.js';
import { digits, parseReaisToCents, safeImageUrl, slugify } from './money.js';

const SETTINGS_KEYS = [
  'cnpj', 'razao_social', 'endereco', 'email', 'whatsapp',
  'prazo_envio', 'frete_centavos', 'mercado_livre_url', 'instagram',
  'cep_origem', 'free_shipping_min_cents',
  'remetente_nome', 'remetente_telefone', 'remetente_email', 'remetente_documento',
  'remetente_endereco', 'remetente_numero', 'remetente_complemento',
  'remetente_bairro', 'remetente_cidade', 'remetente_uf',
];

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export function missingColumnName(error) {
  const msg = [error?.message, error?.details, error?.hint].filter(Boolean).join(' ');
  const patterns = [
    /column ["']?(?:[\w."]+\.)?(\w+)["']? does not exist/i,
    /Could not find the ['"](\w+)['"] column/i,
    /coluna ["']?(?:[\w."]+\.)?(\w+)["']? n[aã]o existe/i,
  ];
  for (const pattern of patterns) {
    const match = msg.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function failDb(error, fallback) {
  const column = missingColumnName(error);
  if (column) fail(422, `Falta a coluna ${column} no banco. Rode a migração no Supabase.`);
  fail(500, fallback);
}

function columnNotice(column) {
  return `Falta a coluna ${column}. O painel abre assim mesmo. Rode a migração no Supabase para usar esse campo.`;
}

async function selectDropping(optional, run) {
  const left = [...optional];
  const missing = [];
  for (;;) {
    const { data, error } = await run(left);
    if (!error) return { data: data || [], missing };
    const column = missingColumnName(error);
    if (column && left.includes(column)) {
      missing.push(column);
      left.splice(left.indexOf(column), 1);
      continue;
    }
    if (column) fail(422, `Falta a coluna ${column} no banco. Rode a migração no Supabase.`);
    fail(500, 'Não foi possível carregar o painel.');
  }
}

export function normalizeProductInput(body, { existingSlug } = {}) {
  const nome = String(body?.nome || '').trim();
  if (nome.length < 2) fail(400, 'Informe o nome do produto.');
  const price = body?.preco == null || String(body.preco).trim() === ''
    ? Number(body?.precoCentavos)
    : parseReaisToCents(body.preco);
  if (!Number.isInteger(price) || price < 100) fail(400, 'O preço mínimo é R$ 1,00.');

  const opcoes = (Array.isArray(body?.opcoes) ? body.opcoes : String(body?.opcoes || '').split(','))
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .filter((item, index, list) => list.indexOf(item) === index);
  if (opcoes.length > 4) fail(400, 'Use no máximo 4 opções (por exemplo Cor e Tamanho).');

  const brutas = Array.isArray(body?.variantes) ? body.variantes : [];
  if (!brutas.length) fail(400, 'Informe o estoque. Sem variações, basta uma linha com a quantidade.');
  const variantes = brutas.map((row) => {
    const atributos = {};
    for (const opcao of opcoes) {
      const valor = String(row?.atributos?.[opcao] ?? row?.[opcao] ?? '').trim();
      if (!valor) fail(400, `Preencha ${opcao} em todas as variações.`);
      atributos[opcao] = valor;
    }
    const estoque = Number(row?.estoque ?? row?.stock);
    if (!Number.isInteger(estoque) || estoque < 0 || estoque > 100000) fail(400, 'O estoque precisa ser um número inteiro.');
    const id = row?.id == null || row.id === '' ? null : Number(row.id);
    const precoVariante = row?.precoCentavos == null || row.precoCentavos === ''
      ? null
      : Number(row.precoCentavos);
    if (precoVariante != null && (!Number.isInteger(precoVariante) || precoVariante < 100)) {
      fail(400, 'O preço da variação precisa ser de pelo menos R$ 1,00, ou ficar em branco.');
    }
    return { id: Number.isInteger(id) ? id : null, atributos, estoque, precoCentavos: precoVariante };
  });
  const chaves = new Set();
  for (const variant of variantes) {
    const chave = JSON.stringify(opcoes.map((opcao) => variant.atributos[opcao]));
    if (chaves.has(chave)) fail(400, 'Há duas variações iguais. Apague a repetida.');
    chaves.add(chave);
  }
  if (!opcoes.length && variantes.length !== 1) fail(400, 'Sem opções, o produto tem uma única quantidade em estoque.');

  const valores = {};
  for (const opcao of opcoes) valores[opcao] = [];
  for (const variant of variantes) {
    for (const opcao of opcoes) {
      const valor = variant.atributos[opcao];
      if (!valores[opcao].includes(valor)) valores[opcao].push(valor);
    }
  }

  const imagens = (Array.isArray(body?.imagens) ? body.imagens : []).map((img, index) => {
    const url = safeImageUrl(img?.url);
    if (!url) fail(400, 'Uma das fotos tem um endereço inválido.');
    return {
      url,
      alt: String(img?.alt || nome).trim().slice(0, 180),
      cor: String(img?.cor || '').trim(),
      posicao: Number.isInteger(img?.posicao) ? img.posicao : index,
    };
  });

  const slugBase = slugify(body?.slug || existingSlug || nome);
  if (!slugBase) fail(400, 'Não foi possível criar o endereço do produto.');

  const swatchesIn = body?.coresHex && typeof body.coresHex === 'object' ? body.coresHex : {};
  const coresHex = {};
  for (const [nomeCor, hex] of Object.entries(swatchesIn)) {
    const cor = String(nomeCor || '').trim();
    const codigo = String(hex || '').trim();
    if (!cor || !codigo) continue;
    if (!/^#[0-9A-Fa-f]{6}$/.test(codigo)) fail(400, 'A cor precisa de um código hexadecimal, por exemplo #2A8F4A.');
    coresHex[cor] = codigo.toUpperCase();
  }

  return {
    nome,
    descricao: String(body?.descricao || '').trim(),
    precoCentavos: price,
    ativo: body?.ativo !== false,
    categoriaId: body?.categoriaId ? Number(body.categoriaId) : null,
    novaCategoria: String(body?.novaCategoria || '').trim(),
    slug: slugBase,
    opcoes,
    valores,
    variantes,
    imagens,
    coresHex,
    pesoKg: parseMeasure(body?.pesoKg, 'peso', 30),
    alturaCm: parseMeasure(body?.alturaCm, 'altura', 200),
    larguraCm: parseMeasure(body?.larguraCm, 'largura', 200),
    comprimentoCm: parseMeasure(body?.comprimentoCm, 'comprimento', 200),
    composicao: String(body?.composicao || '').trim().slice(0, 500),
    cuidados: String(body?.cuidados || '').trim().slice(0, 500),
    medidas: String(body?.medidas || '').trim().slice(0, 4000),
  };
}

function parseMeasure(value, nome, max) {
  if (value == null || String(value).trim() === '') return null;
  const n = Number(String(value).trim().replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0 || n > max) {
    fail(400, `Confira a ${nome}. Use um número maior que zero.`);
  }
  return Math.round(n * 1000) / 1000;
}

async function categoryId(db, input) {
  if (input.novaCategoria) {
    const slug = slugify(input.novaCategoria);
    if (!slug) fail(400, 'Dê um nome para a categoria.');
    const { data, error } = await db.from('categories').upsert({ name: input.novaCategoria, slug }, { onConflict: 'slug' }).select('id').single();
    if (error) fail(500, 'Não foi possível salvar a categoria.');
    return data.id;
  }
  return input.categoriaId || null;
}

export async function saveProduct(id, body) {
  const db = getDb();
  let existing = null;
  if (id) {
    const { data, error } = await db.from('products').select('id, slug').eq('id', id).maybeSingle();
    if (error || !data) fail(404, 'Produto não encontrado.');
    existing = data;
  }
  const input = normalizeProductInput(body, { existingSlug: existing?.slug });
  const categoria = await categoryId(db, input);
  const row = {
    name: input.nome,
    description: input.descricao,
    price_cents: input.precoCentavos,
    category_id: categoria,
    option_order: input.opcoes,
    option_values: input.valores,
    active: input.ativo,
    weight_kg: input.pesoKg,
    height_cm: input.alturaCm,
    width_cm: input.larguraCm,
    length_cm: input.comprimentoCm,
    color_swatches: input.coresHex,
    composition: input.composicao,
    care: input.cuidados,
    measurements: input.medidas,
    updated_at: new Date().toISOString(),
  };

  let productId = existing?.id;
  if (!existing) {
    let slug = input.slug;
    for (let n = 2; n < 50; n += 1) {
      const { data, error } = await insertProduct(db, { ...row, slug });
      if (!error) {
        productId = data.id;
        break;
      }
      if (!/duplicate|unique/i.test(error.message || '')) failDb(error, 'Não foi possível criar o produto.');
      slug = `${input.slug}-${n}`;
    }
    if (!productId) fail(500, 'Não foi possível criar o produto.');
  } else {
    const { error } = await updateProduct(db, productId, row);
    if (error) failDb(error, 'Não foi possível salvar o produto.');
  }

  const { data: atuais, error: atuaisError } = await db.from('product_variants').select('id').eq('product_id', productId);
  if (atuaisError) fail(500, 'Não foi possível salvar as variações.');
  const mantidos = new Set(input.variantes.map((variant) => variant.id).filter(Boolean));
  for (const atual of atuais || []) {
    if (mantidos.has(Number(atual.id))) continue;
    const { count } = await db.from('order_items').select('id', { count: 'exact', head: true }).eq('variant_id', atual.id);
    if (count) {
      await db.from('product_variants').update({ active: false, stock: 0 }).eq('id', atual.id);
    } else {
      const { error } = await db.from('product_variants').delete().eq('id', atual.id);
      if (error) await db.from('product_variants').update({ active: false, stock: 0 }).eq('id', atual.id);
    }
  }
  for (const variant of input.variantes) {
    const payload = { attributes: variant.atributos, stock: variant.estoque, active: true, product_id: productId, price_cents: variant.precoCentavos ?? null };
    if (variant.id) {
      const { error } = await db.from('product_variants').update(payload).eq('id', variant.id).eq('product_id', productId);
      if (error) fail(500, 'Não foi possível salvar uma variação.');
    } else {
      const { error } = await db.from('product_variants').insert(payload);
      if (error) fail(400, 'Não foi possível incluir a variação. Confira se ela não está repetida.');
    }
  }

  await db.from('product_images').delete().eq('product_id', productId);
  if (input.imagens.length) {
    const { error } = await db.from('product_images').insert(input.imagens.map((img) => ({
      product_id: productId,
      url: img.url,
      alt: img.alt,
      color: img.cor || null,
      position: img.posicao,
    })));
    if (error) fail(500, 'O produto foi salvo, mas as fotos não.');
  }
  return productId;
}

export async function uploadImage(body) {
  const type = sniff(body?.dataBase64, body?.contentType);
  if (!type) fail(400, 'Envie uma foto JPG, PNG ou WebP.');
  const buffer = Buffer.from(String(body.dataBase64 || ''), 'base64');
  if (buffer.length < 32 || buffer.length > 3_500_000) fail(400, 'A foto precisa ter até 3,5 MB.');
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  const path = `produtos/${randomUUID()}.${ext}`;
  const db = getDb();
  const { error } = await db.storage.from('produtos').upload(path, buffer, { contentType: type, upsert: false });
  if (error) fail(500, 'Não foi possível guardar a foto. Confira se o bucket produtos existe e é público.');
  const { data } = db.storage.from('produtos').getPublicUrl(path);
  return { url: data.publicUrl, path };
}

function sniff(dataBase64, contentType) {
  const buffer = Buffer.from(String(dataBase64 || '').slice(0, 64), 'base64');
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (contentType) return null;
  return null;
}

const PRODUCT_OPTIONAL = ['weight_kg', 'height_cm', 'width_cm', 'length_cm', 'color_swatches', 'composition', 'care', 'measurements'];

function semMedidas(payload) {
  if (!Object.hasOwn(payload, 'measurements')) return payload;
  const copia = { ...payload };
  delete copia.measurements;
  return copia;
}

async function insertProduct(db, payload) {
  let result = await db.from('products').insert(payload).select('id').single();
  if (result.error && missingColumnName(result.error) === 'measurements') {
    result = await db.from('products').insert(semMedidas(payload)).select('id').single();
  }
  return result;
}

async function updateProduct(db, productId, payload) {
  let result = await db.from('products').update(payload).eq('id', productId);
  if (result.error && missingColumnName(result.error) === 'measurements') {
    result = await db.from('products').update(semMedidas(payload)).eq('id', productId);
  }
  return result;
}

function productSelect(optional) {
  const extra = optional.length ? `${optional.join(', ')},` : '';
  return `
      id, slug, name, description, price_cents, option_order, option_values, active, category_id, updated_at,
      ${extra}
      categories ( id, name, slug ),
      product_variants ( id, attributes, stock, active, price_cents ),
      product_images ( id, url, alt, color, position )
    `;
}

export async function adminCatalog() {
  const db = getDb();
  const [{ data: products, missing }, categoriesResult] = await Promise.all([
    selectDropping(PRODUCT_OPTIONAL, (optional) => db.from('products').select(productSelect(optional)).order('name')),
    db.from('categories').select('id, name, slug').order('name'),
  ]);
  if (categoriesResult.error) {
    const column = missingColumnName(categoriesResult.error);
    if (column) fail(422, `Falta a coluna ${column} no banco. Rode a migração no Supabase.`);
    fail(500, 'Não foi possível carregar o painel.');
  }
  return {
    products,
    categories: categoriesResult.data || [],
    avisos: missing.map(columnNotice),
  };
}

export async function removeProduct(id) {
  const db = getDb();
  const { count } = await db.from('order_items').select('id', { count: 'exact', head: true }).eq('product_id', id);
  if (count) fail(409, 'Este produto já está em pedidos. Pause a venda em vez de excluir.');
  const { error } = await db.from('products').delete().eq('id', id);
  if (error) fail(500, 'Não foi possível excluir o produto.');
}

export async function removeCategory(id) {
  const db = getDb();
  const { count } = await db.from('products').select('id', { count: 'exact', head: true }).eq('category_id', id);
  if (count) fail(409, 'Essa categoria ainda tem produtos.');
  const { error } = await db.from('categories').delete().eq('id', id);
  if (error) fail(500, 'Não foi possível excluir a categoria.');
}

const ORDER_OPTIONAL = [
  'freight_service', 'freight_carrier', 'freight_days', 'freight_service_id',
  'shipping_status', 'melhor_envio_cart_id', 'melhor_envio_cart_ids',
];

function orderSelect(optional) {
  const extra = optional.length ? `${optional.join(', ')},` : '';
  return `
    id, code, status, customer_name, customer_email, customer_phone, address,
    subtotal_cents, freight_cents, ${extra}
    total_cents, attention, receipt_url, capture_method,
    paid_at, created_at, stock_applied,
    order_items ( name, attributes, quantity, unit_price_cents )
  `;
}

export async function adminOrders() {
  const db = getDb();
  const { data, missing } = await selectDropping(
    ORDER_OPTIONAL,
    (optional) => db.from('orders').select(orderSelect(optional)).order('created_at', { ascending: false }).limit(100),
  );
  return { pedidos: data, avisos: missing.map(columnNotice) };
}

export async function saveSettings(body) {
  const db = getDb();
  const rows = [];
  for (const key of SETTINGS_KEYS) {
    if (body?.[key] == null) continue;
    let value = String(body[key]).trim();
    if (key === 'cep_origem') {
      value = digits(value);
      if (value && value.length !== 8) fail(400, 'O CEP de origem precisa ter 8 números.');
    }
    if (key === 'remetente_uf') {
      value = value.toUpperCase();
      if (value && !/^[A-Z]{2}$/.test(value)) fail(400, 'A UF de quem envia precisa ter duas letras.');
    }
    if ((key === 'frete_centavos' || key === 'free_shipping_min_cents') && value !== '' && !/^\d+$/.test(value)) {
      fail(400, 'Informe o valor em centavos, ou deixe em branco.');
    }
    rows.push({ key, value });
  }
  if (!rows.length) return;
  const { error } = await db.from('store_settings').upsert(rows);
  if (error) failDb(error, 'Não foi possível salvar os dados da loja.');
}

export { SETTINGS_KEYS };

export async function saveCategory(id, body) {
  const nome = String(body?.nome || '').trim();
  if (nome.length < 2) fail(400, 'Informe o nome da categoria.');
  const slug = slugify(body?.slug || nome);
  if (!slug) fail(400, 'Não foi possível criar o endereço da categoria.');
  const db = getDb();
  if (id) {
    const { data, error } = await db.from('categories').update({ name: nome, slug }).eq('id', id).select('id');
    if (error) fail(409, 'Já existe uma categoria com esse endereço, ou não foi possível salvar.');
    if (!data?.length) fail(404, 'Categoria não encontrada.');
    return id;
  }
  const { data, error } = await db.from('categories').insert({ name: nome, slug }).select('id').single();
  if (error) fail(409, 'Já existe uma categoria com esse nome/endereço.');
  return data.id;
}

export async function saveOrderTracking(code, body) {
  const texto = String(body?.rastreio || '').trim().slice(0, 300);
  const db = getDb();
  const { data, error } = await db.from('orders')
    .update({ shipping_status: texto, updated_at: new Date().toISOString() })
    .eq('code', code)
    .select('id');
  if (error) failDb(error, 'Não foi possível salvar o rastreio.');
  if (!data?.length) fail(404, 'Pedido não encontrado.');
}

// Excluir pedido é definitivo: só com o código digitado igual ao do pedido.
export function confirmacaoExclusaoValida(code, confirmacao) {
  const esperado = String(code || '').trim();
  return esperado.length > 0
    && typeof confirmacao === 'string'
    && confirmacao.trim() === esperado;
}

export async function removeOrder(code, body) {
  if (!confirmacaoExclusaoValida(code, body?.confirmacao)) {
    fail(400, 'Digite o código do pedido para confirmar a exclusão.');
  }
  const db = getDb();
  const { data: order, error } = await db.from('orders')
    .select('id, code, status, stock_applied')
    .eq('code', code)
    .maybeSingle();
  if (error) fail(500, 'Não foi possível carregar o pedido.');
  if (!order) fail(404, 'Pedido não encontrado.');

  const { data: items, error: itemsError } = await db.from('order_items')
    .select('variant_id, quantity')
    .eq('order_id', order.id);
  if (itemsError) fail(500, 'Não foi possível carregar as peças do pedido.');

  // Se o estoque já tinha sido baixado (pedido pago), devolve as peças às
  // variantes antes de apagar, somando linhas repetidas da mesma variante
  // (kit expandido). Pedido pendente/cancelado/estornado não baixou ou já
  // devolveu, então não mexe no estoque. O estorno na InfinitePay é outra
  // coisa e continua sendo feito no app dela.
  let estoqueDevolvido = false;
  if (order.stock_applied) {
    const devolver = new Map();
    for (const item of items || []) {
      if (item.variant_id == null) continue;
      const variantId = Number(item.variant_id);
      devolver.set(variantId, (devolver.get(variantId) || 0) + Number(item.quantity));
    }
    for (const [variantId, quantity] of devolver) {
      const { data: variant, error: variantError } = await db.from('product_variants')
        .select('id, stock')
        .eq('id', variantId)
        .maybeSingle();
      if (variantError) fail(500, 'Não foi possível devolver o estoque do pedido.');
      if (!variant) continue;
      const { error: updateError } = await db.from('product_variants')
        .update({ stock: Number(variant.stock) + quantity })
        .eq('id', variantId);
      if (updateError) fail(500, 'Não foi possível devolver o estoque do pedido.');
      estoqueDevolvido = true;
    }
  }

  const { error: deleteItemsError } = await db.from('order_items').delete().eq('order_id', order.id);
  if (deleteItemsError) fail(500, 'Não foi possível excluir o pedido.');
  const { error: deleteOrderError } = await db.from('orders').delete().eq('id', order.id);
  if (deleteOrderError) fail(500, 'Não foi possível excluir o pedido.');
  return { ok: true, code: order.code, estoqueDevolvido };
}
