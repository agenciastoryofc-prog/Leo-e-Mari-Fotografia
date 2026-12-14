import { createHmac, scryptSync, timingSafeEqual, randomBytes } from "node:crypto";

// Login simples do estúdio: uma senha (ADMIN_PASSWORD) e cookie assinado com SESSION_SECRET.
const SEGREDO = () => process.env.SESSION_SECRET || "troque-este-segredo-em-producao";
const DURACAO_MS = 30 * 24 * 60 * 60 * 1000;

const assinar = (valor) => createHmac("sha256", SEGREDO()).update(valor).digest("base64url");

export function criarCookieSessao() {
  const expira = Date.now() + DURACAO_MS;
  const valor = `${expira}.${randomBytes(8).toString("base64url")}`;
  return `${valor}.${assinar(valor)}`;
}

export function sessaoValida(cookie) {
  if (!cookie) return false;
  const i = cookie.lastIndexOf(".");
  if (i < 0) return false;
  const valor = cookie.slice(0, i);
  const a = Buffer.from(cookie.slice(i + 1));
  const b = Buffer.from(assinar(valor));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  return Number(valor.split(".")[0]) > Date.now();
}

export function senhaConfere(tentativa) {
  const senha = process.env.ADMIN_PASSWORD;
  if (!senha) return false;
  const sal = "leomari-studio";
  const a = scryptSync(String(tentativa ?? ""), sal, 32);
  const b = scryptSync(senha, sal, 32);
  return timingSafeEqual(a, b);
}

export function lerCookies(req) {
  const out = {};
  for (const parte of (req.headers.cookie || "").split(";")) {
    const i = parte.indexOf("=");
    if (i > 0) out[parte.slice(0, i).trim()] = decodeURIComponent(parte.slice(i + 1).trim());
  }
  return out;
}

export function exigirLogin(req, res, next) {
  if (sessaoValida(lerCookies(req).sessao)) return next();
  res.redirect(303, "/entrar");
}

/** Tentativas de login por IP (proteção simples contra força bruta). */
const tentativas = new Map();
export function limiteLogin(ip) {
  const agora = Date.now();
  const t = (tentativas.get(ip) || []).filter((x) => agora - x < 15 * 60 * 1000);
  t.push(agora);
  tentativas.set(ip, t);
  return t.length <= 10;
}
