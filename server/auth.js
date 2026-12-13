import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE = 'llb_painel';
const WEEK = 7 * 24 * 60 * 60;

function mac(secret, value) {
  return createHmac('sha256', secret).update(String(value)).digest();
}

export function secretsMatch(secret, given, expected) {
  if (!secret || expected == null || String(expected) === '') return false;
  return timingSafeEqual(mac(secret, given ?? ''), mac(secret, expected));
}

export function adminEnv(name) {
  return String(process.env[name] ?? '').trim();
}

export function panelConfigured() {
  return Boolean(adminEnv('ADMIN_SESSION_SECRET') && adminEnv('ADMIN_EMAIL') && adminEnv('ADMIN_PASSWORD'));
}

export function signSession(secret, exp = Date.now() + WEEK * 1000) {
  const body = Buffer.from(JSON.stringify({ v: 1, exp })).toString('base64url');
  const sig = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function readSession(secret, token) {
  if (!secret || !token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', secret).update(body).digest('base64url');
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload?.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sessionCookie(token, req) {
  const secure = process.env.VERCEL === '1' || req?.headers?.['x-forwarded-proto'] === 'https';
  const parts = [
    `${COOKIE}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${token ? WEEK : 0}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}
