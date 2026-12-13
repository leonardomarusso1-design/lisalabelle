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
    ['GET', 'admin/pedidos', 503],
    ['POST', 'admin/upload', 503],
    ['PUT', 'admin/configuracoes', 503],
    ['DELETE', 'admin/produtos/3', 503],
    ['POST', 'admin/pedidos/LLB-1/enviado', 503],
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

test('sem banco e sem senha a loja não inventa catálogo nem acesso', async () => {
  const loja = await call('GET', '/api/loja');
  assert.equal(loja.status, 200);
  assert.equal(loja.json.pagamentoConfigurado, false);
  assert.equal(loja.json.whatsapp, '');
  const produtos = await call('GET', '/api/produtos');
  assert.equal(produtos.status, 503);
  const login = await call('POST', '/api/admin/login', { email: 'a@b.c', password: 'x' });
  assert.equal(login.status, 503);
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
