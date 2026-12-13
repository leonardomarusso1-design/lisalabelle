function isDeepApiPath(path) {
  return path.startsWith('/api/') && path.length > '/api/'.length;
}

function normalizeSuffix(value) {
  if (value == null || value === '') return '';
  let text = String(value).trim();
  try {
    text = decodeURIComponent(text);
  } catch {
    /* valor já estava decodificado */
  }
  text = text.replace(/^\/+/, '');
  if (text === 'api') return '';
  if (text.startsWith('api/')) text = text.slice(4);
  return text.replace(/\/+$/, '');
}

function headerSuffix(req) {
  const headers = req?.headers || {};
  const names = ['x-forwarded-uri', 'x-original-uri', 'x-vercel-original-url', 'x-invoke-path'];
  for (const name of names) {
    const value = headers[name] ?? headers[name.toLowerCase()];
    if (typeof value !== 'string' || !value.startsWith('/')) continue;
    try {
      const pathname = new URL(value, 'http://localhost').pathname.replace(/\/+$/, '') || '/';
      const suffix = normalizeSuffix(pathname);
      if (suffix) return suffix;
    } catch {
      /* próximo cabeçalho */
    }
  }
  return '';
}

/** Restaura /api/admin/session quando a Vercel entrega a função em /api?__path=... */
export function prepareApiRequest(req) {
  const url = new URL(req.url || '/', 'http://localhost');
  let path = url.pathname.replace(/\/+$/, '') || '/';
  const captured = url.searchParams.get('__path');
  url.searchParams.delete('__path');
  // O compilador da Vercel também acrescenta ?path= com o mesmo valor.
  if (captured != null && url.searchParams.get('path') === captured) url.searchParams.delete('path');

  if (!isDeepApiPath(path)) {
    const suffix = normalizeSuffix(captured) || headerSuffix(req);
    if (suffix) path = `/api/${suffix}`;
  }

  const query = url.searchParams.toString();
  req.url = `${path}${query ? `?${query}` : ''}`;
}
