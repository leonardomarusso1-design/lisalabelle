export function parseReaisToCents(input) {
  const raw = String(input ?? '').trim().replace(/\s/g, '').replace(/^R\$/i, '');
  if (!raw) return null;
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [reais, frac = ''] = normalized.split('.');
  const cents = Number(reais) * 100 + Number(frac.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents < 0) return null;
  return cents;
}

export function moneyFromCents(cents) {
  const n = Number(cents) || 0;
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(n));
  const reais = Math.floor(abs / 100).toLocaleString('pt-BR');
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}R$\u00a0${reais},${frac}`;
}

export function safeHttpUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    return url.toString();
  } catch {
    return '';
  }
}

export function safeOrigin(value) {
  const url = safeHttpUrl(value);
  if (!url) return '';
  return new URL(url).origin;
}

export function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

export function phoneE164BR(input) {
  const d = digits(input);
  if (d.startsWith('55') && d.length >= 12 && d.length <= 13) return `+${d}`;
  if (d.length >= 10 && d.length <= 11) return `+55${d}`;
  return '';
}

export function safeImageUrl(value) {
  const raw = String(value || '').trim();
  if (raw.startsWith('/fotos/') && !raw.includes('..')) return raw;
  return safeHttpUrl(raw);
}

export function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
