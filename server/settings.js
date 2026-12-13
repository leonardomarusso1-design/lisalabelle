import { getDb, isDbConfigured } from './db.js';
import { phoneE164BR, safeHttpUrl, safeOrigin } from './money.js';
import { paymentConfigured } from './payment.js';

const KNOWN_INSTAGRAM = 'https://www.instagram.com/lisalabelleofc';

function pick(fromDb, key, envName) {
  const dbValue = String(fromDb[key] ?? '').trim();
  if (dbValue) return dbValue;
  return String(process.env[envName] || '').trim();
}

export async function loadSettings() {
  const fromDb = {};
  if (isDbConfigured()) {
    const { data, error } = await getDb().from('store_settings').select('key, value');
    if (!error && Array.isArray(data)) {
      for (const row of data) fromDb[row.key] = row.value ?? '';
    }
  }

  const freteRaw = pick(fromDb, 'frete_centavos', 'STORE_FREIGHT_CENTS');
  let freteCentavos = null;
  if (freteRaw !== '') {
    const n = Number(freteRaw);
    if (Number.isInteger(n) && n >= 0) freteCentavos = n;
  }

  const whatsapp = phoneE164BR(pick(fromDb, 'whatsapp', 'STORE_WHATSAPP')).replace('+', '');

  return {
    nome: 'Lisa La Belle',
    instagram: safeHttpUrl(pick(fromDb, 'instagram', 'INSTAGRAM_URL') || KNOWN_INSTAGRAM),
    whatsapp: whatsapp.length >= 12 ? whatsapp : '',
    cnpj: pick(fromDb, 'cnpj', 'STORE_CNPJ'),
    razaoSocial: pick(fromDb, 'razao_social', 'STORE_LEGAL_NAME'),
    endereco: pick(fromDb, 'endereco', 'STORE_ADDRESS'),
    email: pick(fromDb, 'email', 'STORE_EMAIL'),
    prazoEnvio: pick(fromDb, 'prazo_envio', 'STORE_SHIPPING_DAYS'),
    freteCentavos,
    mercadoLivreUrl: safeHttpUrl(pick(fromDb, 'mercado_livre_url', 'MERCADO_LIVRE_URL')),
    pagamentoConfigurado: paymentConfigured(),
    siteUrl: safeOrigin(process.env.SITE_URL),
  };
}

export function toPublicSettings(settings) {
  return {
    nome: settings.nome,
    instagram: settings.instagram,
    whatsapp: settings.whatsapp,
    cnpj: settings.cnpj,
    razaoSocial: settings.razaoSocial,
    endereco: settings.endereco,
    email: settings.email,
    prazoEnvio: settings.prazoEnvio,
    freteCentavos: settings.freteCentavos,
    mercadoLivreUrl: settings.mercadoLivreUrl,
    pagamentoConfigurado: settings.pagamentoConfigurado,
    siteUrl: settings.siteUrl,
  };
}
