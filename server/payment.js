export function decidePaymentAction(event, check) {
  if (check && check.paid === true && check.success !== false) return 'pay';
  if (!check || check.success === false) return 'ignore';
  if (event === 'refunded') return 'refund';
  if (event === 'canceled' || event === 'cancelled') return 'cancel';
  return 'ignore';
}

export function describeLine(item) {
  const order = Array.isArray(item.option_order) ? item.option_order : [];
  const attrs = item.attributes || {};
  const parts = (order.length ? order : Object.keys(attrs)).map((key) => attrs[key]).filter(Boolean);
  return parts.length ? `${item.name} — ${parts.join(' · ')}` : item.name;
}

export function paymentConfigured() {
  const handle = String(process.env.INFINITEPAY_HANDLE || '').trim().replace(/^\$/, '');
  return Boolean(handle && safeSite());
}

function safeSite() {
  const raw = String(process.env.SITE_URL || '').trim();
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin : '';
  } catch {
    return '';
  }
}

export function gatewayMessage(data) {
  const msg = String(data?.message || data?.error_description || '');
  if (!msg || /inchk_|api[_ ]?key|service_role/i.test(msg)) {
    return 'A InfinitePay recusou a criação do link. Confira a InfiniteTag e se o checkout integrado está ligado.';
  }
  return msg.slice(0, 300);
}
