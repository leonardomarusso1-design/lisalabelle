// Só serve para desenhar swatches e placeholders. As cores do catálogo vêm de produtos.json.
const HEX = {
  Azul: '#2750B8',
  Cinza: '#6E7278',
  Verde: '#2F9E4F',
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
};

export const colorHex = (nome) => HEX[nome] || '#BDB5AD';
