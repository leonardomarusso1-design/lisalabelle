import { getDb } from './db.js';
import { missingColumnName } from './admin.js';

const PRODUCT_SELECT = `
  id, slug, name, description, price_cents, option_order, option_values, active, category_id,
  composition, care, color_swatches, measurements,
  categories ( name, slug ),
  product_variants ( id, attributes, stock, price_cents, active ),
  product_images ( id, url, alt, color, position )
`;

export function toPublicProduct(row) {
  const variantes = (row.product_variants || [])
    .filter((variant) => variant.active)
    .map((variant) => ({
      id: Number(variant.id),
      atributos: variant.attributes || {},
      estoque: variant.stock,
      precoCentavos: variant.price_cents ?? row.price_cents,
    }));
  const opcoes = Array.isArray(row.option_order) ? row.option_order : [];
  const valores = { ...(row.option_values || {}) };
  for (const opcao of opcoes) {
    if (!Array.isArray(valores[opcao]) || valores[opcao].length === 0) {
      const vistos = [];
      for (const variant of variantes) {
        const valor = variant.atributos?.[opcao];
        if (valor && !vistos.includes(valor)) vistos.push(valor);
      }
      valores[opcao] = vistos;
    }
  }
  const imagens = (row.product_images || [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((img) => ({
      url: img.url,
      alt: img.alt || row.name,
      cor: img.color || '',
      posicao: img.position,
    }));
  return {
    id: Number(row.id),
    slug: row.slug,
    nome: row.name,
    descricao: row.description || '',
    precoCentavos: row.price_cents,
    categoria: row.categories?.name || '',
    categoriaSlug: row.categories?.slug || '',
    opcoes,
    valores,
    variantes,
    imagens,
    composicao: row.composition || '',
    cuidados: row.care || '',
    coresHex: row.color_swatches && typeof row.color_swatches === 'object' ? row.color_swatches : {},
    medidas: row.measurements || '',
  };
}

async function selectRows(run) {
  let { data, error } = await run(PRODUCT_SELECT);
  if (error && missingColumnName(error) === 'measurements') {
    ({ data, error } = await run(PRODUCT_SELECT.replace('measurements,', '')));
  }
  if (error) {
    const err = new Error('Não foi possível carregar os produtos.');
    err.status = 500;
    throw err;
  }
  return data || [];
}

export async function listPublicProducts() {
  const db = getDb();
  const data = await selectRows((columns) => db.from('products').select(columns).eq('active', true).order('name'));
  return data.map(toPublicProduct);
}

export async function getPublicProduct(slug) {
  const db = getDb();
  const data = await selectRows((columns) => db.from('products').select(columns).eq('slug', slug).eq('active', true).maybeSingle());
  const row = Array.isArray(data) ? data[0] : data;
  return row ? toPublicProduct(row) : null;
}
