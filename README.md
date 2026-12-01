# Mapa de calor de toques

Ferramenta para ver, sobre o mockup de uma tela, onde os usuários tocam a partir de um CSV de eventos. Gera ranking de áreas, insights e PDF.

## Estrutura
- `public/`: o site (HTML estático). É o que o Cloudflare Pages publica.
- `worker/worker.js`: referência do Worker que faz o "Mapear com Claude". Ele roda separado no Cloudflare e não é publicado pelo Pages.

## Deploy (Cloudflare Pages ligado a este repositório)
- Framework preset: None
- Build command: vazio
- Build output directory: `public`

Cada push na `main` publica o site sozinho.

## Worker
Variáveis no Worker `mapa-de-calor` (Settings > Variables and Secrets):
- `ANTHROPIC_API_KEY` (Secret)
- `ALLOWED_ORIGIN` (Text): endereço do site no Pages. Aceita os subendereços de deploy.
- `MODEL` (Text, opcional)

A URL do Worker fica em `public/index.html`, na constante `MAP_ENDPOINT`.

## Dados
O CSV é lido só no navegador. No "Mapear com Claude", o mockup reduzido e os nomes dos eventos vão para o Worker e dele para a API da Anthropic.
