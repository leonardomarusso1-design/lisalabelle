// Configurações editáveis da loja. Nada aqui é inventado: o que falta fica vazio.

// Preencha para ativar os links do rodapé. Ex.: 'https://instagram.com/seuusuario'
export const INSTAGRAM_URL = 'https://www.instagram.com/lisalabelleofc';
// Somente dígitos com DDI+DDD. Ex.: '5511999999999'
export const WHATSAPP_NUMBER = '';

// URL pública da loja (sem barra no fim). Usada em canonical e dados estruturados.
// Deixe vazio até o domínio ser definido; depois preencha, ex.: 'https://lisalabelle.com.br'
export const SITE_URL = '';

export const STORE_NAME = 'Lisa La Belle';
export const STORE_DESCRIPTION =
  'Vestuário feminino e masculino: conjuntos, shorts, camisetas e peças versáteis para o dia a dia, em tamanhos P a GG.';

// SKUs exibidos no hero e na vitrine "Em destaque" da home (ordem = ordem de exibição).
export const HERO_SKU = 'CJ03';
export const HERO_COLOR = 'Marrom';
export const FEATURED_SKUS = ['CJ03', 'VE01', 'CMI-M', 'CMI-P', 'CMI-G', 'SM01', 'CF06', 'CJ05', 'CR04', 'CM01', 'CM08', 'CJ02'];

// Kit de shorts (aba "Kits"). "De" = quantidade × preço unitário do short em produtos.json.
export const KIT = { sku: 'SM01', qtd: 3, preco: 67.9, nome: 'Kit com 3 Shorts Masculinos com Bolso' };

// Kit pronto (cores fixas, o cliente só escolhe o tamanho de cada short).
export const KIT_PRONTO = {
  nome: 'Kit 3 Shorts Masculinos: Verde, Preto e Cinza',
  cores: [{ nome: 'Verde Bandeira', rotulo: 'Verde' }, { nome: 'Preto', rotulo: 'Preto' }, { nome: 'Chumbo', rotulo: 'Cinza' }],
  imagem: '/fotos/kits/kit-verde-preto-cinza.webp',
};

// Foto que representa cada categoria na home (evita close aleatório).
export const CATEGORY_LOOK = {
  Feminino: { sku: 'CJ03', cor: 'Marrom' },
  Masculino: { sku: 'CM01', cor: 'Azul Marinho' },
};

export const BANNER = {
  src: '/banners/black-friday-kit-panoramic-v2.webp',
  alt: 'Black Friday: kit com 3 shorts masculinos tactel por R$ 67,90 (de R$ 95,70), 29% off',
};

// Faixa que passa da direita para a esquerda (Black Friday).
export const MARQUEE_ITEMS = [
  'BLACK FRIDAY LISA LA BELLE',
  'KIT 3 SHORTS POR R$ 67,90',
  '29% OFF NO KIT TÁCTEL',
  'MONTE SEU KIT: ESCOLHA COR E TAMANHO',
  'TAMANHOS P · M · G · GG',
  'OFERTA POR TEMPO LIMITADO',
];

// Depoimentos REAIS. Enquanto vazio, a home mostra o bloco de vantagens (sem depoimento falso).
// Formato: { texto: '...', autor: 'Nome', detalhe: 'Cidade / peça comprada' }
export const TESTIMONIALS = [];

// Perguntas frequentes usadas na seção AEO (respostas baseadas apenas no catálogo).
export const FAQ = [
  {
    pergunta: 'Quais tamanhos vocês têm?',
    resposta: 'As peças do catálogo são oferecidas nos tamanhos P, M, G e GG. Em cada produto você vê quais combinações de cor e tamanho estão disponíveis.',
  },
  {
    pergunta: 'Posso montar um kit com cores diferentes?',
    resposta: 'Sim. Na página Kits você pode escolher o kit pronto (verde, preto e cinza) ou usar a opção “Montar meu kit” para escolher a cor e o tamanho de cada um dos três shorts.',
  },
  {
    pergunta: 'Como sei se uma peça está disponível?',
    resposta: 'A disponibilidade aparece em cada produto: tamanhos esgotados ficam riscados e, quando há poucas unidades, mostramos “Últimas unidades”.',
  },
  {
    pergunta: 'Onde tiro dúvidas sobre pedido, troca ou frete?',
    resposta: 'Use o canal de contato no rodapé da loja. Assim que o checkout e as políticas forem configuradas, estas informações também passam a constar aqui.',
  },
];
