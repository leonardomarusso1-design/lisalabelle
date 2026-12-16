// Só serve para desenhar swatches e placeholders. As cores do catálogo vêm de produtos.json.
const HEX = {
  Azul: '#2750B8',
  Cinza: '#6E7278',
  Verde: '#2A8F4A',
  'Azul Bebe': '#A9CCE8',
  'Azul Marinho': '#1F2D4D',
  'Azul Royal': '#2750B8',
  'Azul Turquesa': '#2BB5C4',
  Branco: '#F4F1EC',
  Branca: '#F4F1EC',
  Chumbo: '#55585C',
  Laranja: '#E8742A',
  Preto: '#222222',
  Preta: '#222222',
  Rosa: '#E8A0B4',
  'Verde Bandeira': '#1C8C4A',
  'Verde Florescente': '#6EE23A',
  'Verde Jade': '#2F9E7B',
  'Verde Militar': '#5A6140',
  Marrom: '#6B4430',
  Nude: '#D9B9A0',
  Cru: '#E6DCC8',
  Bege: '#CDB896',
  Vermelha: '#B01E28',
  Vinho: '#6E2430',
  Roxa: '#AF2C9A',
  Salmão: '#E09080',
  'Rosa pink': '#E67B9A',
  'Verde-água': '#A9C9C0',
  Rosê: '#E4B8AA',
  'Azul clara': '#7EADD0',
};

export function colorHex(nome, mapa) {
  const custom = mapa?.[nome];
  if (typeof custom === 'string' && /^#[0-9A-Fa-f]{6}$/.test(custom)) return custom;
  return HEX[nome] || '#8A8178';
}

export function swatchInk(hex) {
  const raw = String(hex || '').replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(raw)) return '#FAF8F6';
  const n = Number.parseInt(raw, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const luz = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luz > 0.62 ? '#1E1B19' : '#F7F3ED';
}
