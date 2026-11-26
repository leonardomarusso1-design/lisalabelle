# Entregas e Melhorias — Lisa La Belle

## 1. Correções Visuais e Responsividade
- [x] **Banner Black Friday sem cortes:** Ajustada a proporção para 16:9 real com `object-contain` e container responsivo, eliminando qualquer corte superior (logo Lisa La Belle) e inferior (chamadas, benefícios e tamanhos).
- [x] **Alinhamento e Centralização Geral:**
  - Hero da Home agora conta com colunas equilibradas (6 cols / 6 cols no desktop) e imagem centralizada.
  - Seção "Compre por Categoria" expandida para 3 blocos simétricos em grid uniforme: Moda Feminina, Moda Masculina e Kits & Combos.
  - Galeria de fotos da página de produto centralizada sem deslocamentos no tablet e desktop.
  - Rodapé reestruturado em 4 colunas balanceadas (Marca, Navegação, Ajuda & Políticas, Atendimento e Horários).

## 2. Fotos e Inventário de Produtos
- [x] **Camiseta Masculina Manga Comprida (CM08):**
  - Resolvido o erro em que estava associada a uma foto de manga curta.
  - Geradas versões em alta resolução studio para as 3 cores reais da planilha de inventário: **Azul Marinho (54 un)**, **Branca (63 un)** e **Preta (1 un)**.
  - Atualizado o catálogo `produtos.json` com caminhos válidos e verificados no disco.
- [x] **Fallback inteligente de fotos:** Implementado em `getPhotos` para garantir que nenhuma cor ou variação exiba silhueta vazia, preservando a apresentação comercial da peça real.

## 3. O Que a Pessoa Vê (Experiência do Cliente / Frontend)
- [x] **Guia de Medidas Oficial (`SizeGuideModal`):** Tabela completa de medidas em centímetros (Busto, Tórax, Cintura, Quadril, Comprimento e Manequim) para Feminino, Masculino e Shorts.
- [x] **Simulador de Frete por CEP (`ShippingCalculator`):** Cálculo rápido com prazos e opções (PAC, Sedex e Frete Grátis para compras acima de R$ 199).
- [x] **Botão Flutuante de WhatsApp (`WhatsAppButton`):** Presente em todas as páginas para atendimento instantâneo e resolução de dúvidas.
- [x] **Dúvidas sobre o produto:** Link direto na página do produto com mensagem pronta informando o SKU e a cor selecionada.
- [x] **Página de Suporte e Ajuda (`/suporte`):** Políticas de troca e devolução em 7 dias sem custos (conforme CDC), prazos de envio, rastreio e FAQ interativo.
- [x] **Checkout Funcional na Sacola (`CartDrawer`):**
  - Aplicação de cupom de desconto (ex: `LISA10`).
  - Desconto automático de 5% no Pix.
  - Barra de progresso para Frete Grátis.
  - Coleta de dados do cliente (Nome, WhatsApp, Endereço e CEP).
  - Envio do pedido formatado em 1 clique para o WhatsApp do lojista.
  - Chave Pix Copia e Cola para pagamento imediato.

## 4. O Que Só Você Vê (Gestão do Lojista / Backoffice `/admin`)
- [x] **Painel de Controle do Lojista (`/admin`):**
  - **Métricas:** Faturamento registrado, total de peças no estoque, valor total do estoque e alertas de estoque baixo.
  - **Gestão de Pedidos:** Acompanhamento de pedidos (status de pagamento, separação e envio), dados do cliente e botão para chamar no WhatsApp.
  - **Inventário em Tempo Real:** Tabela completa de estoque grade por grade (P, M, G, GG) com alerta de peças esgotadas ou com poucas unidades.
  - **Configurações:** Edição da chave Pix da loja, WhatsApp comercial e valor de frete grátis.
  - **Guia do Lojista:** Checklist prático para contratação de domínio (.com.br), gateway de pagamento real e emissão de etiquetas pelo Melhor Envio.
