# Mapa de calor de toques

Ferramenta para ver, sobre os prints das telas, onde os usuários tocam a partir de um CSV de eventos. Várias telas, ranking por tela e entre telas, insights, PDF e "Mapear com Claude".

## Estrutura
- `public/`: o site (HTML estático, prints de exemplo).
- `src/index.js`: o Worker. Serve o site e a rota `POST /api/map` do "Mapear com Claude".
- `wrangler.jsonc`: configuração do Worker `mapadecalor`.

## Deploy
O Worker `mapadecalor` no Cloudflare está ligado a este repositório: cada push na `main` publica sozinho.

Secret no Worker (Settings > Variables and Secrets):
- `ANTHROPIC_API_KEY` (Secret)
- `MODEL` (Text, opcional; padrão `claude-sonnet-5-5`)

A rota `/api/map` só aceita chamadas da própria página.

## Dados
O CSV é lido só no navegador. No "Mapear com Claude", o print da tela (reduzido) e os nomes dos eventos vão para o Worker e dele para a API da Anthropic. Telas e áreas ficam salvas no navegador de cada pessoa.
