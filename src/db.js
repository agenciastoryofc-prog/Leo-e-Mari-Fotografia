import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomBytes } from "node:crypto";
import { CONTRATO_MODELO } from "./contrato-modelo.js";

// Dados do estúdio usados no contrato (editáveis em Configurações).
export const PADROES_ESTUDIO = {
  estudio_nome: "Léo & Mari Fotografia",
  estudio_razao: "LEANDRO RODRIGUES",
  estudio_documento: "61.307.832/0001-40",
  estudio_endereco: "Rua São Bernardo do Campo",
  estudio_telefone: "(31) 97112-9334",
  estudio_email: "leandrostore01@gmail.com",
  estudio_pix: "CNPJ 61.307.832/0001-40 - LEANDRO RODRIGUES - Conta empresarial",
  estudio_cidade: "Ipatinga/MG",
};

/** Abre (ou cria) o banco SQLite e aplica o esquema. */
export function abrirBanco(caminho = process.env.DB_PATH || "dados/studio.db") {
  if (caminho !== ":memory:") mkdirSync(dirname(caminho), { recursive: true });
  const db = new Database(caminho);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY,
      nome TEXT NOT NULL,
      telefone TEXT, email TEXT, cpf TEXT, endereco TEXT,
      tipo_servico TEXT, data_evento TEXT, local_evento TEXT,
      status TEXT NOT NULL DEFAULT 'lead',
      observacoes TEXT,
      criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS pacotes (
      id INTEGER PRIMARY KEY,
      nome TEXT NOT NULL,
      preco_centavos INTEGER NOT NULL,
      descricao TEXT,
      itens TEXT,
      ativo INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS orcamentos (
      id INTEGER PRIMARY KEY,
      cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      itens_json TEXT NOT NULL,
      desconto_centavos INTEGER NOT NULL DEFAULT 0,
      validade TEXT,
      observacoes TEXT,
      status TEXT NOT NULL DEFAULT 'enviado',
      aceito_em TEXT,
      criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS contratos (
      id INTEGER PRIMARY KEY,
      cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      texto TEXT NOT NULL,
      hash_sha256 TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'aguardando',
      assinatura_nome TEXT, assinatura_cpf TEXT, assinatura_ip TEXT, assinatura_navegador TEXT, assinado_em TEXT,
      criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS galerias (
      id INTEGER PRIMARY KEY,
      cliente_id INTEGER REFERENCES clientes(id) ON DELETE SET NULL,
      token TEXT NOT NULL UNIQUE,
      titulo TEXT NOT NULL,
      codigo TEXT UNIQUE,
      subtitulo TEXT,
      pasta_drive TEXT NOT NULL,
      capa_arquivo_id TEXT,
      pin TEXT,
      limite_selecao INTEGER,
      permitir_download INTEGER NOT NULL DEFAULT 1,
      selecao_enviada_em TEXT,
      criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS favoritas (
      galeria_id INTEGER NOT NULL REFERENCES galerias(id) ON DELETE CASCADE,
      arquivo_id TEXT NOT NULL,
      nome_arquivo TEXT NOT NULL,
      criado_em TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (galeria_id, arquivo_id)
    );
    CREATE TABLE IF NOT EXISTS config (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
  `);
  // Migrações simples: colunas novas dos contratos
  const colunas = new Set(db.prepare("PRAGMA table_info(contratos)").all().map((c) => c.name));
  for (const [nome, tipo] of [["dados_json", "TEXT"], ["autoriza_portfolio", "INTEGER"], ["contratada_nome", "TEXT"], ["contratada_ip", "TEXT"], ["contratada_assinado_em", "TEXT"], ["govbr_arquivo", "TEXT"], ["govbr_enviado_em", "TEXT"]]) {
    if (!colunas.has(nome)) db.exec(`ALTER TABLE contratos ADD COLUMN ${nome} ${tipo}`);
  }
  const atual = db.prepare("SELECT valor FROM config WHERE chave = 'contrato_modelo'").get()?.valor;
  // troca o modelo genérico da 1ª versão pelo contrato do estúdio (não mexe em modelos editados)
  if (!atual || atual.includes("[descrever sinal, parcelas e datas]")) salvarConfig(db, "contrato_modelo", CONTRATO_MODELO);
  for (const [k, v] of Object.entries(PADROES_ESTUDIO)) db.prepare("INSERT OR IGNORE INTO config (chave, valor) VALUES (?, ?)").run(k, v);
  return db;
}

/** Código curto e legível da galeria para a Área do cliente (ex.: ANAPEDRO-7K2). */
export function codigoGaleria(titulo) {
  const base = String(titulo || "GALERIA").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10) || "GALERIA";
  const sufixo = Array.from(randomBytes(3), (b) => "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[b % 32]).join("");
  return `${base}-${sufixo}`;
}

export const novoToken = () => randomBytes(16).toString("base64url");

export const STATUS_CLIENTE = {
  lead: "Lead",
  orcamento: "Orçamento enviado",
  fechado: "Contrato fechado",
  realizado: "Evento realizado",
  entregue: "Fotos entregues",
  perdido: "Não fechou",
};

export const config = (db, chave, padrao = "") => db.prepare("SELECT valor FROM config WHERE chave = ?").get(chave)?.valor ?? padrao;
export const salvarConfig = (db, chave, valor) =>
  db.prepare("INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor").run(chave, valor);
