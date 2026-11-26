# Lisa La Belle — vitrine/ecommerce

React + Vite + Tailwind CSS (v3). Frontend estático, sem backend. Sacola salva em `localStorage`.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/
```

Se o build falhar com “fotos não encontradas”, confirme que `public/fotos/` existe. As fotos ficam em `public/` e são copiadas para `dist/` no build — **não edite só o `dist/`**.

## O que foi atualizado

- Banner Black Friday enviado pelo cliente em `public/banners/black-friday-kit.webp`.
- Faixa animada da direita para a esquerda, hovers suaves, botões de CTA em destaque e entradas ao rolar.
- Ícones de Pix, cartão, boleto, compra segura, envio e trocas (`src/components/TrustBar.jsx` e rodapé).
- Fotos antigas de baixa resolução substituídas por versões em alta resolução (fotos boas do Drive + recriações que preservam a peça original).
- Descrições ampliadas no catálogo, com `beneficios`, `cuidados` e campos de SEO.
- SEO/GEO/AEO: meta tags, Open Graph, canonical (quando `SITE_URL` é preenchido), JSON-LD de Organization/WebSite/Product e seção de perguntas frequentes.

## Catálogo

**`public/produtos.json`** — buscado em tempo de execução (`fetch('/produtos.json')`). Basta editar e republicar.

Campos obrigatórios: `sku`, `nome`, `categoria`, `tecido`, `preco`, `cores[]`, `tamanhos[]`.

Opcionais: `preco_promocional`, `estoque`, `fotos`, `descricao`, `beneficios[]`, `cuidados`, `seo_title`, `seo_description`.

Fotos: `fotos` pode ser uma lista (mesma foto para todas as cores) ou um objeto `{ "Preto": ["..."] }`. Arquivos em `public/fotos/`.

## Antes de publicar

1. **Domínio:** preencha `SITE_URL` em `src/config.js` para ativar canonical, og:url e URLs absolutas no JSON-LD. Gere também um `sitemap.xml` com o domínio final.
2. **WhatsApp:** preencha `WHATSAPP_NUMBER` em `src/config.js` (somente dígitos, com DDI+DDD). Enquanto vazio, o botão de contato abre o Instagram.
3. **Pagamentos e frete:** os ícones são de apresentação. Confirme com a operação quais meios estão realmente ativos e ajuste `TrustBar.jsx`/rodapé se necessário. O checkout ainda não está conectado — o botão “Finalizar” avisa isso.
4. **Depoimentos:** `TESTIMONIALS` está vazio de propósito; a home mostra vantagens em vez de avaliações falsas. Preencha com depoimentos reais quando houver.

## Deploy na Vercel

Importe a pasta, framework Vite, build `npm run build`, saída `dist`. O `vercel.json` redireciona rotas para `index.html` (SPA).
"# lisalabelle" 
