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

  const gratisRaw = String(fromDb.free_shipping_min_cents ?? '').trim();
  let freteGratisAPartirCentavos = null;
  if (gratisRaw !== '') {
    const n = Number(gratisRaw);
    if (Number.isInteger(n) && n >= 0) freteGratisAPartirCentavos = n;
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
    freteGratisAPartirCentavos,
    cepOrigem: String(fromDb.cep_origem || '').replace(/\D/g, ''),
    remetenteNome: String(fromDb.remetente_nome || '').trim(),
    remetenteTelefone: String(fromDb.remetente_telefone || '').trim(),
    remetenteEmail: String(fromDb.remetente_email || '').trim(),
    remetenteDocumento: String(fromDb.remetente_documento || '').trim(),
    remetenteEndereco: String(fromDb.remetente_endereco || '').trim(),
    remetenteNumero: String(fromDb.remetente_numero || '').trim(),
    remetenteComplemento: String(fromDb.remetente_complemento || '').trim(),
    remetenteBairro: String(fromDb.remetente_bairro || '').trim(),
    remetenteCidade: String(fromDb.remetente_cidade || '').trim(),
    remetenteUf: String(fromDb.remetente_uf || '').trim(),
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
    freteGratisAPartirCentavos: settings.freteGratisAPartirCentavos,
    mercadoLivreUrl: settings.mercadoLivreUrl,
    pagamentoConfigurado: settings.pagamentoConfigurado,
    siteUrl: settings.siteUrl,
  };
}
