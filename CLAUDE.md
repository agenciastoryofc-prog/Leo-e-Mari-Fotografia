# Léo & Mari Studio — instruções para o Claude

Sistema da Léo & Mari Fotografia (Ipatinga/MG): clientes, pacotes, orçamentos, contratos com aceite online e galerias com fotos do Google Drive.

- Stack: Node 22 (ESM), Express 5, better-sqlite3, HTML gerado no servidor (`src/html.js`), CSS em `public/estilo.css`. Sem framework de front.
- Rotas: painel em `src/painel.js` (login por ADMIN_PASSWORD), páginas do cliente em `src/publico.js` (`/cliente`, `/g/:token`, `/o/:token`, `/c/:token`), banco em `src/db.js`, Drive em `src/drive.js`.
- Testes: `npm test` (node:test). Rodar sempre antes de enviar.
- Produção: Railway, projeto "emoção intuitiva", serviço Leo-e-Mari-Fotografia, volume em `/dados` (banco `/dados/studio.db`). Cada push na branch `main` publica sozinho.
  Link: https://leo-e-mari-fotografia-production.up.railway.app (`/painel` e `/cliente`).
- Identidade visual: verde musgo, dourado, creme; Cormorant Garamond + Montserrat.
- Regras: nunca inventar preços, datas ou cláusulas; o modelo de contrato é uma base a ser revisada por advogado. Nunca pedir senhas ou tokens no chat.
- Os donos não são programadores: explicar em português simples, passo a passo, e pedir print quando precisarem mexer em alguma tela.
