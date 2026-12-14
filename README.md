# Léo & Mari Studio

Sistema da Léo & Mari Fotografia para **clientes, orçamentos, contratos e galerias**.
As fotos ficam no **Google Drive** de vocês; o cliente vê tudo numa página com capa, entra com **código + senha** e escolhe as favoritas.

## O que faz
- **Clientes**: cadastro, funil (lead → orçamento → contrato → evento → entregue), WhatsApp com um toque.
- **Pacotes e orçamentos**: link de orçamento elegante; o cliente toca em “Aceitar orçamento”.
- **Contratos**: gerados com os dados do cliente e do orçamento; o cliente assina pelo link (nome completo + CPF válido + “li e concordo”), com registro de data/hora, IP e código SHA-256 do texto. Botão para salvar em PDF.
- **Galerias pelo Google Drive**: cole o link da pasta (compartilhada como “qualquer pessoa com o link”), escolha a capa, defina senha e limite de fotos. O cliente:
  - entra pela **Área do cliente** (`/cliente`) com código + senha, ou pelo link direto + senha;
  - vê capa, mosaico e tela cheia; marca favoritas ❤; baixa (se permitido); envia a seleção.
  - Vocês recebem a lista de nomes dos arquivos, pronta para filtrar no Lightroom.

> O modelo de contrato é uma **base** com campos a completar. Revisem com um advogado. Para contratos de valor alto, plataformas como gov.br/Clicksign dão assinatura com validade jurídica mais forte.

## Rodar no computador
```bash
npm install
cp .env.example .env   # edite a senha
ADMIN_PASSWORD=minhasenha SESSION_SECRET=abc npm start
# painel: http://localhost:3000/painel   ·   área do cliente: http://localhost:3000/cliente
```
Testes: `npm test`

## Colocar na internet
Precisa de um serviço Node com **disco persistente** (o banco é um arquivo SQLite):
- **Railway / Render / Fly.io**: criar o serviço a partir deste repositório, adicionar um volume montado em `/dados` e as variáveis `ADMIN_PASSWORD`, `SESSION_SECRET`, `NODE_ENV=production`, `DB_PATH=/dados/studio.db`.
- **VPS** (Hostinger, DigitalOcean…): `docker build -t studio . && docker run -d -p 3000:3000 -v studio:/dados --env-file .env studio` (o disco em /dados é criado no `docker run`; no Railway, pelo painel), com HTTPS (Caddy ou Nginx).

Depois, apontem um subdomínio (ex.: `galeria.seusite.com.br`) e coloquem no site da Léo & Mari um botão **“Área do cliente”** com esse link.

## Backup
Copiem o arquivo do banco (`/dados/studio.db`) periodicamente. As fotos já ficam no Drive.
