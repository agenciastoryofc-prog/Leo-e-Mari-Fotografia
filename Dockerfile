FROM node:22-bookworm-slim
WORKDIR /app
# ferramentas para compilar o better-sqlite3 caso o binário pronto não esteja disponível
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY public ./public
ENV NODE_ENV=production DB_PATH=/dados/studio.db PORT=3000
EXPOSE 3000
CMD ["node", "src/server.js"]
