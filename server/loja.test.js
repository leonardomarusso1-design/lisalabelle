import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import handler from '../api/index.js';
import { aplicarCep } from '../src/lib/cep.js';
import { findVariant, isValueAvailable, photosFor } from '../src/lib/variants.js';
import { adminEnv, readSession, secretsMatch, signSession } from './auth.js';
import { buildLinkBody } from './infinitepay.js';
import { parseReaisToCents } from './money.js';
import { decidePaymentAction, describeLine } from './payment.js';
import { prepareApiRequest } from './request-url.js';
import { handleRequest } from './router.js';
import { confirmacaoExclusaoValida, missingColumnName } from './admin.js';
import { KIT, applyKitPricesToLines, distributeKitUnitPrices, expandKitItems, kitGroups, planKit } from './kit.js';
import { customerFrom } from './orders.js';
import {
  applyFreeShipping,
  buildCartBody,
  CALC_URL,
  CART_URL,
  categoryKind,
  computeQuote,
  documentFields,
  fallbackQuote,
  formatMeError,
  packageFor,
  parseQuotes,
  pickOption,
  planCartCalls,
  reaisStringToCents,
  resolveSender,
  senderProblems,
  userAgent,
} from './shipping.js';

const saved = {};
const keys = [
  'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_EMAIL', 'ADMIN_PASSWORD',
  'ADMIN_SESSION_SECRET', 'INFINITEPAY_HANDLE', 'INFINITEPAY_API_KEY', 'SITE_URL',
];
for (const key of keys) {
  saved[key] = process.env[key];
  delete process.env[key];
}

test.after(() => {
  for (const key of keys) {
    if (saved[key] == null) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

function variantsFromSeed() {
  const sql = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  const block = sql.split('-- SEED_VARIANTS')[1].split('-- END_SEED_VARIANTS')[0];
  const rows = [...block.matchAll(/\('([^']+)', '([^']+)', (\d+)\)/g)].map((match) => ({
    cor: match[1],
    tam: match[2],
    estoque: Number(match[3]),
  }));
  assert.equal(sql.includes('3997'), false);
  assert.match(sql, /3190/);
  return { sql, rows };
}

test('o short permanece a R$ 31,90 com as 14 variações informadas', () => {
  const { rows } = variantsFromSeed();
  assert.equal(rows.length, 14);
  assert.equal(rows.reduce((sum, row) => sum + row.estoque, 0), 30);
  assert.equal(rows.some((row) => row.cor === 'Preto' && row.tam === '40 P'), false);
  assert.equal(rows.some((row) => row.cor === 'Verde' && row.tam === '48 GG'), false);
  assert.equal(parseReaisToCents('31,90'), 3190);
  assert.equal(parseReaisToCents('R$ 31,90'), 3190);
  assert.equal(parseReaisToCents('31.90'), 3190);
});

test('as 14 camisolas custam R$ 79,90, com um tamanho cada e estoque zerado', () => {
  const sql = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  const mapa = sql.split('-- MAPA')[1].split('-- END_MAPA')[0];
  const rows = [...mapa.matchAll(/^-- (camisola-[a-z0-9-]+) (P|M|G|GG) (.+) 7990 0$/gm)];
  assert.equal(rows.length, 14);
  const porTamanho = {};
  for (const row of rows) {
    porTamanho[row[2]] = (porTamanho[row[2]] || 0) + 1;
    assert.match(sql, new RegExp(row[1]));
  }
  assert.deepEqual(porTamanho, { P: 2, M: 4, G: 4, GG: 4 });
  const seed = sql.split('-- SEED_CAMISOLAS')[1].split('-- END_SEED_CAMISOLAS')[0];
  assert.equal(seed.match(/7990, 0,/g).length, 14);
  assert.match(sql, /measurements text not null default ''/);
  assert.match(sql, /newsletter_subscribers/);
  assert.equal(seed.includes('95%'), false);
  const painel = readFileSync(new URL('../src/pages/Painel.jsx', import.meta.url), 'utf8');
  assert.match(painel, /Medidas da peça/);
  assert.match(painel, /multiple/);
});

test('newsletter sem banco não finge que gravou', async () => {
  const res = await call('POST', '/api/newsletter', { email: 'ana@example.com' });
  assert.equal(res.status, 503);
  assert.match(res.json.erro, /ainda não está ligado/);
  const invalido = await call('POST', '/api/newsletter', { email: 'nao-e-email' });
  assert.equal(invalido.status, 503);
});

test('combinações sem estoque não podem ser escolhidas', () => {
  const { rows } = variantsFromSeed();
  const variantes = rows.map((row, id) => ({
    id,
    estoque: row.estoque,
    atributos: { Cor: row.cor, Tamanho: row.tam },
  }));
  const opcoes = ['Cor', 'Tamanho'];
  assert.equal(isValueAvailable(variantes, opcoes, { Cor: 'Preto' }, 'Tamanho', '40 P'), false);
  assert.equal(isValueAvailable(variantes, opcoes, { Cor: 'Verde' }, 'Tamanho', '48 GG'), false);
  assert.equal(isValueAvailable(variantes, opcoes, { Cor: 'Azul' }, 'Tamanho', '40 P'), true);
  assert.equal(isValueAvailable(variantes, opcoes, { Cor: 'Preto' }, 'Tamanho', '42 M'), true);
  assert.equal(findVariant(variantes, opcoes, { Cor: 'Preto', Tamanho: '40 P' }), null);
  const azul = findVariant(variantes, opcoes, { Cor: 'Azul', Tamanho: '46 G' });
  assert.equal(azul.estoque, 4);
});

test('foto de outra cor não substitui a cor sem imagem', () => {
  const imagens = [{ url: '/fotos/short/preto.webp', cor: 'Preto', posicao: 0 }];
  assert.deepEqual(photosFor(imagens, { Cor: 'Azul' }), []);
  assert.equal(photosFor(imagens, { Cor: 'Preto' })[0].url, '/fotos/short/preto.webp');
});

test('link da InfinitePay usa centavos, frete e a URL da loja', () => {
  const body = buildLinkBody({
    handle: 'loja',
    siteUrl: 'https://lisalabelle.vercel.app',
    apiKey: true,
    customer: { name: 'Ana', email: 'ana@example.com', phone_number: '+5511999999999' },
    address: { cep: '01001000', street: 'Rua A', number: '1', neighborhood: 'Centro', city: 'São Paulo', state: 'SP', complement: '' },
    order: {
      code: 'LLB-TESTE',
      freight_cents: 0,
      items: [{ name: 'Short', attributes: { Cor: 'Azul', Tamanho: '40 P' }, option_order: ['Cor', 'Tamanho'], quantity: 1, price: 3190 }],
    },
  });
  assert.equal(body.items[0].price, 3190);
  assert.equal(body.items[0].description, 'Short — Azul · 40 P');
  assert.equal(body.order_nsu, 'LLB-TESTE');
  assert.equal(body.redirect_url, 'https://lisalabelle.vercel.app/pedido/retorno');
  assert.equal(body.webhook.url, 'https://lisalabelle.vercel.app/api/webhooks/infinitepay');
  assert.equal(body.options.single_payment, true);
  assert.equal(JSON.stringify(body).includes('inchk_'), false);
  assert.equal(describeLine({
    name: 'Short',
    attributes: { Cor: 'Azul', Tamanho: '40 P' },
    option_order: ['Cor', 'Tamanho'],
  }), 'Short — Azul · 40 P');
});

test('pagamento só baixa estoque depois da confirmação da InfinitePay', () => {
  assert.equal(decidePaymentAction('paid', { success: true, paid: true }), 'pay');
  assert.equal(decidePaymentAction('paid', { success: false, paid: false }), 'ignore');
  assert.equal(decidePaymentAction('canceled', { success: true, paid: true }), 'pay');
  assert.equal(decidePaymentAction('canceled', { success: true, paid: false }), 'cancel');
  assert.equal(decidePaymentAction('refunded', { success: true, paid: false }), 'refund');
  assert.equal(decidePaymentAction('', { success: true, paid: false }), 'ignore');
});

test('sessão do painel não aceita cookie adulterado', () => {
  const secret = 'segredo-de-teste';
  const token = signSession(secret, Date.now() + 1000);
  assert.ok(readSession(secret, token));
  assert.equal(readSession('outro', token), null);
  assert.equal(readSession(secret, `${token}x`), null);
  assert.equal(secretsMatch(secret, 'senha', 'senha'), true);
  assert.equal(secretsMatch(secret, 'errada', 'senha'), false);
  assert.equal(secretsMatch(secret, 'senha', ''), false);
});

test('login ignora maiúsculas e espaços nas variáveis e separa senha errada de servidor sem configuração', async () => {
  process.env.ADMIN_SESSION_SECRET = ' segredo-de-teste \n';
  process.env.ADMIN_EMAIL = ' Dono@Loja.com \r\n';
  process.env.ADMIN_PASSWORD = 'senha-forte\n';
  try {
    assert.equal(adminEnv('ADMIN_EMAIL'), 'Dono@Loja.com');
    const ok = await call('POST', '/api/admin/login', { email: 'dono@loja.com', password: 'senha-forte' });
    assert.equal(ok.status, 200);
    const ruim = await call('POST', '/api/admin/login', { email: 'dono@loja.com', password: 'outra' });
    assert.equal(ruim.status, 401);
    assert.equal(ruim.json.erro, 'E-mail ou senha incorretos.');
    assert.equal(JSON.stringify(ruim.json).includes('ADMIN_'), false);
    delete process.env.ADMIN_PASSWORD;
    const semSenha = await call('POST', '/api/admin/login', { email: 'dono@loja.com', password: 'senha-forte' });
    assert.equal(semSenha.status, 503);
    assert.equal(semSenha.json.erro, 'O acesso do painel ainda não foi configurado.');
    assert.equal(JSON.stringify(semSenha.json).includes('ADMIN_'), false);
  } finally {
    delete process.env.ADMIN_SESSION_SECRET;
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;
  }
});

test('rotas com mais de um segmento chegam na mesma função', async () => {
  const casos = [
    ['GET', 'admin/session', 503],
    ['POST', 'admin/login', 503],
    ['POST', 'webhooks/infinitepay', 503],
    ['GET', 'produtos/SM01', 503],
    ['GET', 'pedidos/LLB-1', 503],
    ['POST', 'pedidos/confirmar', 503],
    ['POST', 'checkout', 503],
    ['POST', 'frete', 503],
    ['GET', 'admin/pedidos', 503],
    ['POST', 'admin/upload', 503],
    ['PUT', 'admin/configuracoes', 503],
    ['DELETE', 'admin/produtos/3', 503],
    ['DELETE', 'admin/pedidos/LLB-1', 503],
    ['POST', 'admin/pedidos/LLB-1/enviado', 503],
    ['POST', 'admin/pedidos/LLB-1/melhor-envio', 503],
  ];
  for (const [method, suffix, status] of casos) {
    const viaQuery = await invoke(method, `/api?__path=${encodeURIComponent(suffix)}`, {});
    assert.equal(viaQuery.status, status, suffix);
    assert.notEqual(viaQuery.json.erro, 'Endereço não encontrado.');
    const direto = await invoke(method, `/api/${suffix}`, {});
    assert.equal(direto.status, status, suffix);
  }

  const req = { method: 'GET', url: '/api?__path=admin/session&__path=outro&foo=1', headers: {} };
  prepareApiRequest(req);
  assert.equal(req.url, '/api/admin/session?foo=1');

  const compiled = { method: 'GET', url: '/api?__path=admin/session&path=admin/session', headers: {} };
  prepareApiRequest(compiled);
  assert.equal(compiled.url, '/api/admin/session');

  const header = { method: 'GET', url: '/api', headers: { 'x-invoke-path': '/api/webhooks/infinitepay' } };
  prepareApiRequest(header);
  assert.equal(header.url, '/api/webhooks/infinitepay');
});

test('o build da Vercel não depende do catch-all e o painel fica fora do índice', () => {
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const apiRewrite = vercel.rewrites.find((item) => String(item.destination).startsWith('/api'));
  assert.ok(apiRewrite);
  assert.match(apiRewrite.source, /\/api\/:path/);
  assert.match(apiRewrite.destination, /__path=:path/);
  assert.equal(existsSync(new URL('../api/index.js', import.meta.url)), true);
  assert.equal(existsSync(new URL('../api/[...path].js', import.meta.url)), false);
  const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.match(robots, /Disallow:\s*\/painel/);
  const painel = readFileSync(new URL('../src/pages/Painel.jsx', import.meta.url), 'utf8');
  assert.equal(painel.includes('Use o e-mail e a senha que você colocou nas variáveis da Vercel.'), false);
  assert.match(painel, /noindex/);
  assert.match(painel, /não foi configurado no servidor/);
  assert.match(painel, /não conseguiu falar com o servidor/);
  const privacidade = readFileSync(new URL('../src/pages/Institucionais.jsx', import.meta.url), 'utf8');
  assert.equal(privacidade.includes('Supabase'), false);
  assert.match(privacidade, /provedor de banco de dados seguro/);
  const seo = readFileSync(new URL('../src/components/Seo.jsx', import.meta.url), 'utf8');
  assert.match(seo, /noindex, nofollow/);
});

test('ViaCEP preenche rua, bairro, cidade e UF sem apagar o que o cliente já digitou', () => {
  const atual = { street: '', neighborhood: 'Centro', city: '', state: '' };
  const preenchido = aplicarCep(atual, {
    logradouro: 'Praça da Sé',
    bairro: 'Sé',
    localidade: 'São Paulo',
    uf: 'sp',
  });
  assert.equal(preenchido.street, 'Praça da Sé');
  assert.equal(preenchido.neighborhood, 'Sé');
  assert.equal(preenchido.city, 'São Paulo');
  assert.equal(preenchido.state, 'SP');
  const semCep = aplicarCep(preenchido, { erro: true });
  assert.equal(semCep.street, 'Praça da Sé');
  const parcial = aplicarCep(preenchido, { logradouro: '', bairro: '', localidade: 'Campinas', uf: 'SP' });
  assert.equal(parcial.street, 'Praça da Sé');
  assert.equal(parcial.neighborhood, 'Sé');
  assert.equal(parcial.city, 'Campinas');
});

test('o painel reconhece coluna que falta na migração', () => {
  assert.equal(missingColumnName({ message: 'column orders.freight_service does not exist' }), 'freight_service');
  assert.equal(missingColumnName({ message: 'Could not find the \'weight_kg\' column of \'products\' in the schema cache' }), 'weight_kg');
  assert.equal(missingColumnName({ message: 'timeout' }), null);
  const painel = readFileSync(new URL('../src/pages/Painel.jsx', import.meta.url), 'utf8');
  assert.match(painel, /const \[aviso, setAviso\]/);
  assert.match(painel, /demorou demais e não carregou/);
});

test('a foto principal do verde no schema é a verde-2', () => {
  const { sql } = variantsFromSeed();
  assert.match(sql, /verde-2\.webp', 'Short tactel masculino verde', 'Verde', 0/);
  assert.match(sql, /verde\.webp', 'Short tactel masculino verde, foto alternativa', 'Verde', 2/);
});

test('cotação do Melhor Envio ignora erro e não usa preço do cliente', async () => {
  assert.equal(reaisStringToCents('19.90'), 1990);
  assert.equal(reaisStringToCents('19.9'), 1990);
  const parsed = parseQuotes([
    {
      id: 1,
      name: 'PAC',
      price: '40.00',
      custom_price: '19.90',
      delivery_time: 5,
      company: { name: 'Correios' },
      packages: [{ dimensions: { height: 4, width: 25, length: 30 }, weight: '0.30' }],
    },
    { id: 2, name: 'SEDEX', error: 'dimensões' },
  ]);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].precoCentavos, 1990);
  assert.equal(parsed[0].serviceId, 1);
  assert.equal(parsed[0].pacotes[0].weight, 0.3);

  const quoted = await computeQuote({
    lines: [{ id: '1', quantity: 1, unitCents: 3190, box: packageFor({}, 'Shorts', 'shorts') }],
    subtotalCents: 3190,
    cep: '01001000',
    settings: { cepOrigem: '01310100', freteCentavos: 1, freteGratisAPartirCentavos: null },
    token: 'tok',
    originCep: '01310100',
    email: 'loja@example.com',
    fetchImpl: async (url) => {
      assert.equal(url, CALC_URL);
      return {
        ok: true,
        json: async () => [{
          id: 2,
          name: 'SEDEX',
          price: '30.00',
          custom_price: '28.50',
          custom_delivery_time: 2,
          company: { name: 'Correios' },
          packages: [{ height: 4, width: 25, length: 30, weight: 0.3 }],
        }],
      };
    },
  });
  assert.equal(quoted.opcoes[0].precoCentavos, 2850);
  assert.equal(pickOption(quoted.opcoes, '2').servico, 'SEDEX');
  assert.equal(pickOption(quoted.opcoes, '99'), null);
});

test('frete grátis zera o preço e mantém o serviço, e a falha cai no valor da loja', async () => {
  const base = [{ id: '3', serviceId: 3, transportadora: 'Jadlog', servico: '.Package', precoCentavos: 2200, prazoDias: 4, pacotes: [], gratis: false }];
  const gratis = applyFreeShipping(base, 3190, 3000);
  assert.equal(gratis[0].precoCentavos, 0);
  assert.equal(gratis[0].serviceId, 3);
  assert.equal(applyFreeShipping(base, 1000, 3000)[0].precoCentavos, 2200);

  const falha = await computeQuote({
    lines: [{ id: '1', quantity: 1, unitCents: 3190, box: packageFor({}, 'Shorts', 'shorts') }],
    subtotalCents: 3190,
    cep: '01001000',
    settings: { freteCentavos: 1500, freteGratisAPartirCentavos: null },
    token: '',
    originCep: '',
    fetchImpl: async () => { throw new Error('não devia chamar'); },
  });
  assert.equal(falha.opcoes[0].id, 'fixo');
  assert.equal(falha.opcoes[0].precoCentavos, 1500);
  assert.equal(falha.opcoes[0].serviceId, null);

  const semNada = fallbackQuote({ subtotalCents: 3190, freeMinCents: null, fixedCents: null });
  assert.equal(semNada.opcoes.length, 0);
  assert.match(semNada.erro, /opção de envio/);
});

test('medidas padrão por categoria e carrinho sem compra de etiqueta', () => {
  assert.equal(categoryKind('Jóias', 'joias'), 'joias');
  assert.deepEqual(packageFor({}, 'Shorts', 'shorts'), { weight: 0.3, height: 4, width: 25, length: 30 });
  assert.deepEqual(packageFor({}, 'Camisolas', 'camisolas'), { weight: 0.3, height: 4, width: 25, length: 30 });
  assert.deepEqual(packageFor({}, 'Bijuterias', 'bijuterias'), { weight: 0.1, height: 2, width: 11, length: 16 });
  assert.equal(packageFor({ weight_kg: '0.5', height_cm: 5, width_cm: 20, length_cm: 21 }, 'Shorts', 'shorts').weight, 0.5);

  const body = buildCartBody({
    serviceId: 1,
    from: { name: 'Loja', postal_code: '01310100' },
    to: { name: 'Ana', postal_code: '01001000' },
    products: [{ name: 'Short', quantity: '1', unitary_value: '31.90' }],
    volumes: [{ height: 4, width: 25, length: 30, weight: 0.3 }],
    insuranceCents: 3190,
    orderCode: 'LLB-1',
    siteUrl: 'https://lisalabelle.vercel.app',
  });
  assert.equal(body.service, 1);
  assert.equal(body.options.non_commercial, true);
  assert.equal(body.options.insurance_value, 31.9);
  assert.equal(Object.hasOwn(body.options, 'invoice'), false);
  assert.equal(/checkout|purchase|generate|imprimir|print/.test(JSON.stringify(body)), false);
  assert.equal(CART_URL, 'https://melhorenvio.com.br/api/v2/me/cart');
  assert.equal(/checkout|purchase|generate|print/.test(CALC_URL + CART_URL), false);

  const calls = planCartCalls({
    carrier: 'Correios',
    serviceId: 1,
    packages: [
      { height: 4, width: 25, length: 30, weight: 0.3 },
      { height: 4, width: 25, length: 30, weight: 0.3 },
    ],
    products: [{ name: 'Short', quantity: '2', unitary_value: '31.90' }],
    subtotalCents: 6380,
    from: { name: 'Loja' },
    to: { name: 'Ana' },
    orderCode: 'LLB-1',
    siteUrl: '',
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].volumes.length, 1);
  assert.equal(calls[1].volumes.length, 1);
  assert.equal(calls[0].options.non_commercial, true);

  assert.deepEqual(documentFields('16571478358'), { document: '16571478358' });
  assert.deepEqual(documentFields('89.794.131/0001-00'), { company_document: '89794131000100' });
  assert.deepEqual(documentFields(''), {});
  assert.equal(userAgent(''), 'Lisa La Belle (loja@lisalabelle.vercel.app)');
  assert.equal(userAgent('loja@example.com'), 'Lisa La Belle (loja@example.com)');
  const sender = resolveSender({ remetenteNome: 'Lisa' }, { MELHOR_ENVIO_ORIGIN_CEP: '01310100', STORE_EMAIL: 'loja@example.com' });
  assert.equal(sender.postalCode, '01310100');
  assert.match(senderProblems(sender).join(','), /telefone/);
  assert.match(formatMeError({ errors: { 'from.document': ['CPF obrigatório'] } }, 422), /from\.document/);
});

test('sem banco e sem senha a loja não inventa catálogo nem acesso', async () => {
  const loja = await call('GET', '/api/loja');
  assert.equal(loja.status, 200);
  assert.equal(loja.json.pagamentoConfigurado, false);
  assert.equal(loja.json.whatsapp, '');
  assert.equal(loja.json.freteGratisAPartirCentavos, null);
  const produtos = await call('GET', '/api/produtos');
  assert.equal(produtos.status, 503);
  const login = await call('POST', '/api/admin/login', { email: 'a@b.c', password: 'x' });
  assert.equal(login.status, 503);
});

test('frete entra no link da InfinitePay com o nome do serviço', () => {
  const body = buildLinkBody({
    handle: 'loja',
    siteUrl: 'https://lisalabelle.vercel.app',
    apiKey: false,
    customer: { name: 'Ana', email: 'ana@example.com', phone_number: '+5511999999999' },
    address: { cep: '01001000', street: 'Rua A', number: '1', neighborhood: 'Centro', city: 'São Paulo', state: 'SP', complement: '' },
    order: {
      code: 'LLB-TESTE',
      freight_cents: 1990,
      freight_service: 'PAC',
      items: [{ name: 'Short', attributes: { Cor: 'Azul' }, option_order: ['Cor'], quantity: 1, price: 3190 }],
    },
  });
  assert.equal(body.items[1].description, 'Frete - PAC');
  assert.equal(body.items[1].price, 1990);
});

function call(method, path, body) {
  const req = { method, url: path, headers: {}, body };
  const res = { statusCode: 200, body: '', setHeader() {}, end(payload) { this.body = payload; } };
  return handleRequest(req, res).then(() => ({ status: res.statusCode, json: JSON.parse(res.body) }));
}

function invoke(method, url, body) {
  const req = { method, url, headers: {}, body };
  const res = { statusCode: 200, body: '', setHeader() {}, end(payload) { this.body = payload; } };
  return handler(req, res).then(() => ({ status: res.statusCode, json: JSON.parse(res.body) }));
}

import { agruparProdutos, emEstoque, nomeCurto } from '../src/lib/agrupar.js';

test('vitrine agrupa P/M/G num card só e põe em estoque primeiro', () => {
  const base = { categoria: 'Feminino', categoriaSlug: 'feminino', opcoes: ['Cor'], valores: { Cor: ['Sortida'] }, imagens: [], coresHex: {} };
  const produtos = [
    { ...base, slug: 'confort-p', nome: 'Camisola Feminina Confort P', precoCentavos: 4890, variantes: [{ id: 1, estoque: 0, precoCentavos: 4890, atributos: { Cor: 'Sortida' } }] },
    { ...base, slug: 'confort-m', nome: 'Camisola Feminina Confort M', precoCentavos: 4890, variantes: [{ id: 2, estoque: 3, precoCentavos: 4890, atributos: { Cor: 'Sortida' } }] },
    { ...base, slug: 'confort-g', nome: 'Camisola Feminina Confort G', precoCentavos: 4890, variantes: [{ id: 3, estoque: 2, precoCentavos: 4890, atributos: { Cor: 'Sortida' } }] },
    { slug: 'SM01', nome: 'Short Tactel Masculino Bermuda Praia Casual Academia Bolso', categoria: 'Shorts', categoriaSlug: 'shorts', opcoes: ['Cor', 'Tamanho'], valores: {}, imagens: [], coresHex: {}, precoCentavos: 3190, variantes: [{ id: 9, estoque: 5, precoCentavos: 3190, atributos: { Cor: 'Azul', Tamanho: '42 M' } }] },
  ];
  const agrupados = agruparProdutos(produtos);
  assert.equal(agrupados.length, 2);
  const camisola = agrupados.find((p) => p.nome === 'Camisola Feminina Confort');
  assert.ok(camisola);
  assert.equal(emEstoque(camisola), true);
  assert.deepEqual(camisola.valores.Tamanho.sort(), ['G', 'M', 'P']);
  assert.equal(camisola.irmaos.length, 3);
  assert.equal(nomeCurto('Short Tactel Masculino Bermuda Praia Casual Academia Bolso'), 'Short tactel masculino');
});

// --- Kit com 3 shorts (SM01) e exclusão de pedido ---

const variantesKit = new Map([
  [11, { slug: 'SM01', priceCents: 3190 }],
  [12, { slug: 'SM01', priceCents: 3190 }],
  [13, { slug: 'SM01', priceCents: 3190 }],
  [99, { slug: 'camisola-confort-m', priceCents: 7990 }],
]);

test('kit aceita 1 item com 3 unidades ou 3 itens de cores variadas', () => {
  assert.equal(KIT.slug, 'SM01');
  assert.equal(KIT.precoCentavos, 6790);
  assert.equal(kitGroups([{ variant_id: 11, quantity: 3, kit: true }]), 1);
  assert.equal(kitGroups([
    { variant_id: 11, quantity: 1, kit: true },
    { variant_id: 12, quantity: 1, kit: true },
    { variant_id: 13, quantity: 1, kit: true },
  ]), 1);
  assert.equal(kitGroups([{ variant_id: 11, quantity: 6, kit: true }]), 2);
  assert.equal(kitGroups([{ variant_id: 11, quantity: 2, kit: false }]), 0);

  const plano = planKit([{ variant_id: 11, quantity: 3, kit: true }], variantesKit);
  assert.equal(plano.grupos, 1);
  assert.equal(plano.subtotalKitCentavos, 9570);
  assert.equal(plano.descontoCentavos, 9570 - 6790);

  const dois = planKit([
    { variant_id: 11, quantity: 3, kit: true },
    { variant_id: 12, quantity: 3, kit: true },
    { variant_id: 99, quantity: 1, kit: false },
  ], variantesKit);
  assert.equal(dois.grupos, 2);
  assert.equal(dois.descontoCentavos, 2 * 9570 - 2 * 6790);
});

test('kit recusa quantidade que não fecha múltiplo de 3', () => {
  for (const quantity of [1, 2, 4, 5]) {
    assert.throws(
      () => planKit([{ variant_id: 11, quantity, kit: true }], variantesKit),
      /kit tem 3 shorts/,
    );
  }
  assert.throws(() => kitGroups([
    { variant_id: 11, quantity: 1, kit: true },
    { variant_id: 12, quantity: 1, kit: true },
  ]), /kit tem 3 shorts/);
});

test('kit recusa variante de outro produto, variante inexistente e kit sem desconto', () => {
  assert.throws(() => planKit([
    { variant_id: 11, quantity: 1, kit: true },
    { variant_id: 12, quantity: 1, kit: true },
    { variant_id: 99, quantity: 1, kit: true },
  ], variantesKit), /vale só para o short/);
  assert.throws(
    () => planKit([{ variant_id: 777, quantity: 3, kit: true }], variantesKit),
    /não foi encontrada/,
  );
  const barato = new Map([[11, { slug: 'SM01', priceCents: 2000 }]]);
  assert.throws(
    () => planKit([{ variant_id: 11, quantity: 3, kit: true }], barato),
    /não saiu mais barato/,
  );
  const igual = new Map([
    [11, { slug: 'SM01', priceCents: 2264 }],
    [12, { slug: 'SM01', priceCents: 2263 }],
    [13, { slug: 'SM01', priceCents: 2263 }],
  ]);
  assert.throws(() => planKit([
    { variant_id: 11, quantity: 1, kit: true },
    { variant_id: 12, quantity: 1, kit: true },
    { variant_id: 13, quantity: 1, kit: true },
  ], igual), /não saiu mais barato/);
});

test('preço do kit se distribui por unidade somando 6790 exatos por grupo', () => {
  assert.deepEqual(distributeKitUnitPrices(1), [2264, 2263, 2263]);
  assert.equal(distributeKitUnitPrices(1).reduce((a, b) => a + b, 0), 6790);
  const dois = distributeKitUnitPrices(2);
  assert.equal(dois.length, 6);
  assert.equal(dois.slice(0, 3).reduce((a, b) => a + b, 0), 6790);
  assert.equal(dois.slice(3).reduce((a, b) => a + b, 0), 6790);
});

test('kit expande para linhas de 1 unidade e o avulso passa como está', () => {
  const expandido = expandKitItems([
    { variant_id: 11, quantity: 3, kit: true },
    { variant_id: 99, quantity: 2, kit: false },
  ]);
  assert.deepEqual(expandido, [
    { variant_id: 11, quantity: 1, kit: true },
    { variant_id: 11, quantity: 1, kit: true },
    { variant_id: 11, quantity: 1, kit: true },
    { variant_id: 99, quantity: 2, kit: false },
  ]);
  assert.equal(expandido.filter((item) => item.kit).reduce((sum, item) => sum + item.quantity, 0), 3);
});

test('linhas do RPC ganham nome e preço do kit, com total exato para a InfinitePay', () => {
  const expanded = expandKitItems([
    { variant_id: 11, quantity: 1, kit: true },
    { variant_id: 12, quantity: 1, kit: true },
    { variant_id: 13, quantity: 1, kit: true },
    { variant_id: 99, quantity: 1, kit: false },
  ]);
  const lines = [
    { variant_id: 11, name: 'Short Tactel', attributes: { Cor: 'Azul', Tamanho: '42 M' }, quantity: 1, price: 3190 },
    { variant_id: 12, name: 'Short Tactel', attributes: { Cor: 'Cinza', Tamanho: '42 M' }, quantity: 1, price: 3190 },
    { variant_id: 13, name: 'Short Tactel', attributes: { Cor: 'Preto', Tamanho: '42 M' }, quantity: 1, price: 3190 },
    { variant_id: 99, name: 'Camisola', attributes: {}, quantity: 1, price: 7990 },
  ];
  const aplicado = applyKitPricesToLines(lines, expanded);
  assert.equal(aplicado.descontoCentavos, 2780);
  assert.deepEqual(aplicado.items.slice(0, 3).map((line) => line.price), [2264, 2263, 2263]);
  assert.ok(aplicado.items.slice(0, 3).every((line) => line.name === 'Kit com 3 shorts tactel masculino'));
  assert.deepEqual(aplicado.items.slice(0, 3).map((line) => line.attributes.Cor), ['Azul', 'Cinza', 'Preto']);
  assert.equal(aplicado.items[3].price, 7990);
  const subtotal = aplicado.items.reduce((sum, line) => sum + line.price * line.quantity, 0);
  assert.equal(subtotal, 6790 + 7990);
  // Sem kit, as linhas voltam intactas.
  assert.equal(applyKitPricesToLines(lines, [{ variant_id: 11, quantity: 1, kit: false }]).descontoCentavos, 0);
});

test('checkout preserva a flag kit enviada pelo front', () => {
  const draft = customerFrom({
    customer: { name: 'Ana Silva', email: 'ana@example.com', phone: '11999999999' },
    address: { cep: '01001000', street: 'Rua A', number: '1', neighborhood: 'Centro', city: 'São Paulo', state: 'SP' },
    items: [
      { variantId: 11, quantity: 3, kit: true },
      { variantId: 99, quantity: 1 },
    ],
  });
  assert.deepEqual(draft.items, [
    { variant_id: 11, quantity: 3, kit: true },
    { variant_id: 99, quantity: 1, kit: false },
  ]);
});

test('excluir pedido exige o código exato na confirmação', () => {
  assert.equal(confirmacaoExclusaoValida('LLB-ABC123', 'LLB-ABC123'), true);
  assert.equal(confirmacaoExclusaoValida('LLB-ABC123', ' LLB-ABC123 '), true);
  assert.equal(confirmacaoExclusaoValida('LLB-ABC123', 'llb-abc123'), false);
  assert.equal(confirmacaoExclusaoValida('LLB-ABC123', 'LLB-ABC12'), false);
  assert.equal(confirmacaoExclusaoValida('LLB-ABC123', ''), false);
  assert.equal(confirmacaoExclusaoValida('LLB-ABC123', undefined), false);
  assert.equal(confirmacaoExclusaoValida('', ''), false);
  const painel = readFileSync(new URL('../src/pages/Painel.jsx', import.meta.url), 'utf8');
  assert.match(painel, /excluirPedido/);
  assert.match(painel, /confirmacao: digitado\.trim\(\)/);
  assert.match(painel, /estorno na InfinitePay é separado/);
});
