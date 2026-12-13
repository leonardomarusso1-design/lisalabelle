# Lisa La Belle

Loja do short tactel. O catálogo, o estoque e os pedidos ficam no Supabase. O pagamento é o checkout da InfinitePay. O painel fica em `/painel` e não aparece no menu.

O preço do short no banco é **R$ 31,90** (3190 centavos), o valor que a peça já tinha no site.

## O que o Leonardo configura

Crie um projeto novo no Supabase (não use os projetos de outros sistemas). No SQL Editor, rode o arquivo `supabase/schema.sql` uma vez. Ele cria as tabelas, liga a segurança e cadastra só o short, com as 14 variações e o estoque de 13/12/2026.

No Storage, confira o bucket `produtos` público. O script tenta criá-lo. As fotos iniciais do short já estão no site (`public/fotos/short/`). Fotos novas sobem pelo painel.

Na Vercel, em Settings → Environment Variables, para Production e Preview:

| Variável | Onde pegar |
| --- | --- |
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | mesma tela, chave `service_role`. Só no servidor. Nunca no site. |
| `ADMIN_EMAIL` | o e-mail que você escolher para entrar no painel |
| `ADMIN_PASSWORD` | a senha que você escolher. Não fica no código. |
| `ADMIN_SESSION_SECRET` | uma frase longa aleatória, diferente da senha |
| `INFINITEPAY_HANDLE` | App ou Conta Web da InfinitePay: a InfiniteTag, sem o `$` |
| `INFINITEPAY_API_KEY` | Checkout → ligar o checkout integrado → criar API Key. Começa com `inchk_` e só aparece uma vez. Recomendada para o link aceitar um pagamento só. |
| `SITE_URL` | `https://lisalabelle.vercel.app` em produção, sem barra no fim. No preview, use a URL daquele preview. |

Opcionais: `STORE_WHATSAPP` (só números, com 55), `STORE_EMAIL`, `STORE_CNPJ`, `STORE_LEGAL_NAME`, `STORE_ADDRESS`, `STORE_SHIPPING_DAYS`, `STORE_FREIGHT_CENTS` (centavos; frete reserva se a cotação falhar; `0` é frete grátis; vazio não publica esse reserva), `MERCADO_LIVRE_URL`, `INSTAGRAM_URL`.

Frete pelo CEP: `MELHOR_ENVIO_TOKEN` (permissões de cotação e de escrever no carrinho), `MELHOR_ENVIO_ORIGIN_CEP` (CEP de origem; se vazio, vale o CEP salvo no painel) e, se quiser, `STORE_EMAIL` no User-Agent da chamada. Dados de quem envia ficam no painel. Se o documento não estiver lá, `STORE_SENDER_DOCUMENT` (CPF ou CNPJ) entra na etiqueta. Também dá para preencher nome, telefone, rua, número, complemento, bairro, cidade e UF por `STORE_SENDER_NAME`, `STORE_SENDER_PHONE`, `STORE_SENDER_EMAIL`, `STORE_SENDER_ADDRESS`, `STORE_SENDER_NUMBER`, `STORE_SENDER_COMPLEMENT`, `STORE_SENDER_DISTRICT`, `STORE_SENDER_CITY` e `STORE_SENDER_STATE`.

Depois de salvar as variáveis, faça um novo deploy. A Vercel não aplica variável nova no deploy que já está no ar.

No app da InfinitePay: ligue **Habilitar checkout integrado**. Não existe ambiente de teste: a primeira conferência é uma compra real de valor baixo, que você pode estornar no app.

## Como entrar no painel

Abra `https://lisalabelle.vercel.app/painel` (não há link na loja). Use o e-mail e a senha das variáveis. Dá para cadastrar, editar, pausar e excluir produtos, com foto, preço, categoria e variações. Jóia pode ficar sem tamanho: apague as opções e informe só o estoque. Os pedidos aparecem na primeira aba. Estoque só baixa quando a InfinitePay confirma o pagamento.

## Como o cliente compra

Escolhe cor e tamanho com estoque, informa o CEP, escolhe o frete e paga na InfinitePay. O frete é cotado de novo no servidor. Pix e cartão são os meios dessa página. A loja não guarda cartão. A volta do pagamento e o webhook (`/api/webhooks/infinitepay`) confirmam o pedido na API oficial `payment_check` antes de marcar como pago.

No painel, um pedido pago com serviço do Melhor Envio pode ir para o carrinho em melhorenvio.com.br. A loja não paga nem imprime a etiqueta.

## Rodar aqui

```bash
npm install
npm run dev
npm test
npm run build
```

Sem as variáveis, a vitrine avisa que o banco não está conectado e o pagamento não abre.
