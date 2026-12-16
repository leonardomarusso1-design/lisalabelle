import { cookieValue, publicError, readJson, send } from './http.js';
import { COOKIE, adminEnv, panelConfigured, readSession, secretsMatch, sessionCookie, signSession } from './auth.js';
import { isDbConfigured } from './db.js';
import { getPublicProduct, listPublicProducts } from './catalog.js';
import { loadSettings, toPublicSettings } from './settings.js';
import { confirmPayment, createCheckout, publicOrder, toPublicOrder } from './orders.js';
import { getDb } from './db.js';
import {
  adminCatalog, adminOrders, removeCategory, removeOrder, removeProduct, saveCategory, saveOrderTracking, saveProduct, saveSettings, uploadImage,
} from './admin.js';
import { publicOption, quoteFreight, sendOrderToCart } from './shipping.js';

function dbOrFail() {
  if (!isDbConfigured()) {
    const err = new Error('A loja ainda não está conectada ao banco.');
    err.status = 503;
    throw err;
  }
}

function adminOrFail(req, res) {
  if (!panelConfigured()) {
    send(res, 503, { erro: 'O acesso do painel ainda não foi configurado.' });
    return false;
  }
  const token = cookieValue(req.headers.cookie, COOKIE);
  if (!readSession(adminEnv('ADMIN_SESSION_SECRET'), token)) {
    send(res, 401, { erro: 'Entre com o e-mail e a senha do painel.' });
    return false;
  }
  return true;
}

export async function handleRequest(req, res) {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = req.method || 'GET';

    if (path === '/api/loja' && method === 'GET') {
      send(res, 200, toPublicSettings(await loadSettings()));
      return;
    }

    if (path === '/api/newsletter' && method === 'POST') {
      if (!isDbConfigured()) {
        send(res, 503, { erro: 'O cadastro de novidades ainda não está ligado.' });
        return;
      }
      const body = await readJson(req);
      const email = String(body?.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) {
        send(res, 400, { erro: 'Informe um e-mail válido.' });
        return;
      }
      const { error } = await getDb().from('newsletter_subscribers').upsert({ email }, { onConflict: 'email' });
      if (error) {
        send(res, 503, { erro: 'Não foi possível guardar o e-mail agora.' });
        return;
      }
      send(res, 200, { ok: true, mensagem: 'E-mail guardado. A loja usa essa lista só para novidades.' });
      return;
    }

    if (path === '/api/produtos' && method === 'GET') {
      dbOrFail();
      send(res, 200, await listPublicProducts());
      return;
    }

    const productMatch = path.match(/^\/api\/produtos\/([^/]+)$/);
    if (productMatch && method === 'GET') {
      dbOrFail();
      const product = await getPublicProduct(decodeURIComponent(productMatch[1]));
      if (!product) {
        send(res, 404, { erro: 'Produto não encontrado.' });
        return;
      }
      send(res, 200, product);
      return;
    }

    if (path === '/api/checkout' && method === 'POST') {
      dbOrFail();
      send(res, 200, await createCheckout(await readJson(req)));
      return;
    }

    if (path === '/api/frete' && method === 'POST') {
      dbOrFail();
      const quote = await quoteFreight(await readJson(req));
      send(res, 200, {
        opcoes: quote.opcoes.map(publicOption),
        aviso: quote.aviso,
        erro: quote.erro,
      });
      return;
    }

    if (path === '/api/webhooks/infinitepay' && method === 'POST') {
      dbOrFail();
      const body = await readJson(req);
      const event = String(body.event || body.type || '').toLowerCase();
      await confirmPayment({
        orderNsu: body.order_nsu,
        transactionNsu: body.transaction_nsu,
        slug: body.invoice_slug || body.slug,
        event,
        captureMethod: body.capture_method,
        receiptUrl: body.receipt_url,
      });
      send(res, 200, { ok: true });
      return;
    }

    if (path === '/api/pedidos/confirmar' && method === 'POST') {
      dbOrFail();
      const body = await readJson(req);
      const loaded = await confirmPayment({
        orderNsu: body.order_nsu || body.code,
        transactionNsu: body.transaction_nsu,
        slug: body.slug || body.invoice_slug,
        event: 'paid',
        captureMethod: body.capture_method,
        receiptUrl: body.receipt_url,
      });
      if (!loaded) {
        send(res, 404, { erro: 'Pedido não encontrado.' });
        return;
      }
      send(res, 200, toPublicOrder(loaded.order, loaded.items));
      return;
    }

    const orderMatch = path.match(/^\/api\/pedidos\/([A-Za-z0-9-]+)$/);
    if (orderMatch && method === 'GET') {
      dbOrFail();
      const order = await publicOrder(orderMatch[1]);
      if (!order) {
        send(res, 404, { erro: 'Pedido não encontrado.' });
        return;
      }
      send(res, 200, order);
      return;
    }

    if (path === '/api/admin/login' && method === 'POST') {
      if (!panelConfigured()) {
        send(res, 503, { erro: 'O acesso do painel ainda não foi configurado.' });
        return;
      }
      const body = await readJson(req);
      const secret = adminEnv('ADMIN_SESSION_SECRET');
      const emailOk = secretsMatch(secret, String(body.email || '').trim().toLowerCase(), adminEnv('ADMIN_EMAIL').toLowerCase());
      const passOk = secretsMatch(secret, String(body.password || ''), adminEnv('ADMIN_PASSWORD'));
      if (!emailOk || !passOk) {
        send(res, 401, { erro: 'E-mail ou senha incorretos.' });
        return;
      }
      res.setHeader('Set-Cookie', sessionCookie(signSession(secret), req));
      send(res, 200, { ok: true });
      return;
    }

    if (path === '/api/admin/logout' && method === 'POST') {
      res.setHeader('Set-Cookie', sessionCookie('', req));
      send(res, 200, { ok: true });
      return;
    }

    if (path === '/api/admin/session' && method === 'GET') {
      if (!adminOrFail(req, res)) return;
      send(res, 200, { ok: true });
      return;
    }

    if (path.startsWith('/api/admin/')) {
      if (!adminOrFail(req, res)) return;
      dbOrFail();
      await handleAdmin(req, res, path, method);
      return;
    }

    send(res, 404, { erro: 'Endereço não encontrado.' });
  } catch (err) {
    if (!err.status || err.status >= 500) console.error(err.message || err);
    const { status, body } = publicError(err);
    send(res, status, body);
  }
}

async function handleAdmin(req, res, path, method) {
  if (path === '/api/admin/catalogo' && method === 'GET') {
    send(res, 200, await adminCatalog());
    return;
  }
  if (path === '/api/admin/produtos' && method === 'POST') {
    const id = await saveProduct(null, await readJson(req));
    send(res, 201, { id });
    return;
  }
  const productMatch = path.match(/^\/api\/admin\/produtos\/(\d+)$/);
  if (productMatch && method === 'PUT') {
    const id = await saveProduct(Number(productMatch[1]), await readJson(req));
    send(res, 200, { id });
    return;
  }
  if (productMatch && method === 'DELETE') {
    await removeProduct(Number(productMatch[1]));
    send(res, 200, { ok: true });
    return;
  }
  if (path === '/api/admin/upload' && method === 'POST') {
    send(res, 201, await uploadImage(await readJson(req)));
    return;
  }
  if (path === '/api/admin/categorias' && method === 'POST') {
    const id = await saveCategory(null, await readJson(req));
    send(res, 201, { id });
    return;
  }
  const categoryMatch = path.match(/^\/api\/admin\/categorias\/(\d+)$/);
  if (categoryMatch && method === 'PUT') {
    const id = await saveCategory(Number(categoryMatch[1]), await readJson(req));
    send(res, 200, { id });
    return;
  }
  if (categoryMatch && method === 'DELETE') {
    await removeCategory(Number(categoryMatch[1]));
    send(res, 200, { ok: true });
    return;
  }
  if (path === '/api/admin/pedidos' && method === 'GET') {
    send(res, 200, await adminOrders());
    return;
  }
  const deleteOrderMatch = path.match(/^\/api\/admin\/pedidos\/([A-Za-z0-9-]+)$/);
  if (deleteOrderMatch && method === 'DELETE') {
    send(res, 200, await removeOrder(deleteOrderMatch[1], await readJson(req)));
    return;
  }
  const shipMatch = path.match(/^\/api\/admin\/pedidos\/([A-Za-z0-9-]+)\/(enviado|cancelar|estornar)$/);
  if (shipMatch && method === 'POST') {
    await orderAction(shipMatch[1], shipMatch[2]);
    send(res, 200, { ok: true });
    return;
  }
  const trackingMatch = path.match(/^\/api\/admin\/pedidos\/([A-Za-z0-9-]+)\/rastreio$/);
  if (trackingMatch && method === 'POST') {
    await saveOrderTracking(trackingMatch[1], await readJson(req));
    send(res, 200, { ok: true });
    return;
  }
  const cartMatch = path.match(/^\/api\/admin\/pedidos\/([A-Za-z0-9-]+)\/melhor-envio$/);
  if (cartMatch && method === 'POST') {
    send(res, 200, await sendOrderToCart(cartMatch[1]));
    return;
  }
  if (path === '/api/admin/configuracoes' && method === 'GET') {
    const { data, error } = await getDb().from('store_settings').select('key, value');
    if (error) {
      send(res, 500, { erro: 'Não foi possível carregar os dados da loja.' });
      return;
    }
    const settings = {};
    for (const row of data || []) settings[row.key] = row.value;
    send(res, 200, settings);
    return;
  }
  if (path === '/api/admin/configuracoes' && method === 'PUT') {
    await saveSettings(await readJson(req));
    send(res, 200, { ok: true });
    return;
  }
  send(res, 404, { erro: 'Endereço não encontrado.' });
}

async function orderAction(code, action) {
  const db = getDb();
  if (action === 'enviado') {
    const { data, error } = await db.from('orders')
      .update({ status: 'enviado', updated_at: new Date().toISOString() })
      .eq('code', code)
      .eq('status', 'pago')
      .select('id');
    if (error || !data?.length) {
      const err = new Error('Só um pedido pago pode ser marcado como enviado.');
      err.status = 409;
      throw err;
    }
    return;
  }
  if (action === 'cancelar') {
    const { data, error } = await db.from('orders')
      .update({ status: 'cancelado', updated_at: new Date().toISOString() })
      .eq('code', code)
      .eq('status', 'pendente')
      .eq('stock_applied', false)
      .select('id');
    if (error || !data?.length) {
      const err = new Error('Este pedido não pode mais ser cancelado por aqui.');
      err.status = 409;
      throw err;
    }
    return;
  }
  const { data, error } = await db.rpc('estornar_pedido', { p_code: code });
  if (error || data?.ok === false) {
    const err = new Error('Não foi possível registrar o estorno.');
    err.status = 409;
    throw err;
  }
}
