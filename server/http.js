export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export function cookieValue(header, name) {
  const parts = String(header || '').split(';');
  for (const part of parts) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return '';
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (req.method === 'GET' || req.method === 'HEAD') return {};
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  if (!chunks.length) return {};
  const raw = Buffer.concat(chunks).toString('utf8');
  if (raw.length > 6_000_000) {
    const err = new Error('O arquivo é grande demais.');
    err.status = 413;
    throw err;
  }
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    const err = new Error('Não foi possível ler os dados enviados.');
    err.status = 400;
    throw err;
  }
}

export function publicError(err) {
  const status = err.status || 500;
  if (status >= 500) return { status, body: { erro: 'Não foi possível concluir agora.' } };
  return { status, body: { erro: err.message || 'Não foi possível concluir.' } };
}
