import express from "express";
import { fileURLToPath } from "node:url";
import { abrirBanco } from "./db.js";
import { criarCookieSessao, exigirLogin, limiteLogin, senhaConfere } from "./auth.js";
import { pagina } from "./html.js";
import { rotasPainel } from "./painel.js";
import { rotasPublicas } from "./publico.js";

export function criarApp(db = abrirBanco()) {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin", "X-Frame-Options": "SAMEORIGIN" });
    next();
  });
  app.use(express.urlencoded({ extended: false, limit: "200kb" }));
  app.use(express.json({ limit: "20kb" }));
  app.use(express.static(fileURLToPath(new URL("../public", import.meta.url)), { maxAge: "1h" }));

  app.get("/", (req, res) => res.redirect("/cliente"));
  app.get("/saude", (req, res) => res.json({ ok: true }));

  const telaEntrar = (erro = "") => pagina({ titulo: "Entrar", painel: false, corpo: `<section class="acesso"><p class="sobre">Léo &amp; Mari Studio</p><h1>Painel</h1>
    <form method="post" action="/entrar"><label>Senha<input type="password" name="senha" required autofocus></label>${erro ? `<p class="erro">${erro}</p>` : ""}<button class="botao">Entrar</button></form></section>` });
  app.get("/entrar", (req, res) => res.send(telaEntrar(process.env.ADMIN_PASSWORD ? "" : "Defina ADMIN_PASSWORD no servidor para liberar o painel.")));
  app.post("/entrar", (req, res) => {
    if (!limiteLogin(req.ip)) return res.status(429).send(telaEntrar("Muitas tentativas. Aguarde 15 minutos."));
    if (!senhaConfere(req.body.senha)) return res.status(401).send(telaEntrar("Senha incorreta."));
    res.cookie("sessao", criarCookieSessao(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 30 * 24 * 3600 * 1000 });
    res.redirect(303, "/painel");
  });
  app.post("/sair", (req, res) => { res.clearCookie("sessao"); res.redirect(303, "/entrar"); });

  app.use("/painel", exigirLogin, rotasPainel(db));
  app.use("/", rotasPublicas(db));
  app.use((req, res) => res.status(404).send(pagina({ titulo: "Não encontrado", painel: false, corpo: "<p class='centro'>Página não encontrada.</p>" })));
  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.env.NODE_ENV === "production" && (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD)) {
    console.error("Defina SESSION_SECRET e ADMIN_PASSWORD antes de iniciar em produção.");
    process.exit(1);
  }
  const porta = Number(process.env.PORT || 3000);
  criarApp().listen(porta, () => console.log(`Léo & Mari Studio em http://localhost:${porta}`));
}
