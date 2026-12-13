import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readSession, secretsMatch, signSession } from './auth.js';
import { buildLinkBody } from './infinitepay.js';
import { parseReaisToCents } from './money.js';
import { decidePaymentAction, describeLine } from './payment.js';
import { handleRequest } from './router.js';
import { findVariant, isValueAvailable, photosFor } from '../src/lib/variants.js';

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
