import express, { Router } from "express";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { gerarPdfContrato } from "./pdf.js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./db.js";
import { esc, pagina, reais, dataBR } from "./html.js";
import { cpfValido, hashTexto, totalOrcamento } from "./contratos.js";
import { idDaPasta, listarFotos, urlDownload, urlImagem } from "./drive.js";

const SEGREDO = () => process.env.SESSION_SECRET || "troque-este-segredo-em-producao";
const passeGaleria = (g) => createHmac("sha256", SEGREDO()).update(`galeria:${g.id}:${g.pin}`).digest("base64url");
const cookies = (req) => Object.fromEntries((req.headers.cookie || "").split(";").map((p) => p.trim().split("=")).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join("="))]));
const iguais = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const liberada = (req, g) => !g.pin || iguais(cookies(req)[`g${g.id}`] || "", passeGaleria(g));
const liberar = (res, g) => res.cookie(`g${g.id}`, passeGaleria(g), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 90 * 24 * 3600 * 1000 });

/** Rodapé com a assinatura do estúdio. */
const rodape = (db) => `<footer class="rodape"><b>${esc(config(db, "estudio_nome", "Léo & Mari Fotografia"))}</b><span>${esc(config(db, "estudio_instagram", ""))}</span><em>Registrando a sua história para fazer a nossa.</em></footer>`;

export function rotasPublicas(db) {
  const r = Router();
  const tentativas = new Map();
  const podeTentar = (chave) => {
    const agora = Date.now(); const t = (tentativas.get(chave) || []).filter((x) => agora - x < 15 * 60 * 1000);
    t.push(agora); tentativas.set(chave, t); return t.length <= 8;
  };

  // ───────── Área do cliente: código + senha ─────────
  const telaCliente = (erro = "") => `<section class="acesso"><p class="sobre">Área do cliente</p><h1>Suas <em>fotos</em></h1>
    <form method="post" action="/cliente"><label>Código da galeria<input name="codigo" required autocomplete="off" placeholder="Ex.: ANAPEDRO-7K2"></label>
    <label>Senha<input name="pin" type="password" inputmode="numeric" required></label>${erro ? `<p class="erro">${esc(erro)}</p>` : ""}<button class="botao">Entrar</button></form></section>`;
  r.get("/cliente", (req, res) => res.send(pagina({ titulo: "Área do cliente", painel: false, corpo: telaCliente() + rodape(db) })));
  r.post("/cliente", (req, res) => {
    if (!podeTentar(`c:${req.ip}`)) return res.status(429).send(pagina({ titulo: "Aguarde", painel: false, corpo: telaCliente("Muitas tentativas. Tente de novo em 15 minutos.") }));
    const g = db.prepare("SELECT * FROM galerias WHERE codigo = ? COLLATE NOCASE").get(String(req.body.codigo || "").trim());
    if (!g || !g.pin || !iguais(g.pin, String(req.body.pin || "").trim())) return res.status(401).send(pagina({ titulo: "Área do cliente", painel: false, corpo: telaCliente("Código ou senha incorretos.") + rodape(db) }));
    liberar(res, g);
    res.redirect(303, `/g/${g.token}`);
  });

  // ───────── Galeria ─────────
  r.get("/g/:token", async (req, res) => {
    const g = db.prepare("SELECT * FROM galerias WHERE token = ?").get(req.params.token);
    if (!g) return res.status(404).send(pagina({ titulo: "Galeria", painel: false, corpo: "<p class='centro'>Galeria não encontrada.</p>" }));
    if (!liberada(req, g)) {
      return res.send(pagina({ titulo: g.titulo, painel: false, corpo: `<section class="acesso"><p class="sobre">Galeria privada</p><h1>${esc(g.titulo)}</h1>
        <form method="post" action="/g/${g.token}/senha"><label>Senha<input name="pin" type="password" inputmode="numeric" required autofocus></label>${req.query.erro ? "<p class='erro'>Senha incorreta.</p>" : ""}<button class="botao">Ver fotos</button></form></section>${rodape(db)}` }));
    }
    let fotos = [], erro = "";
    try { fotos = await listarFotos(g.pasta_drive); } catch (e) { erro = "As fotos ainda estão sendo preparadas. Tente novamente em instantes."; }
    const fav = new Set(db.prepare("SELECT arquivo_id FROM favoritas WHERE galeria_id = ?").all(g.id).map((f) => f.arquivo_id));
    const capa = g.capa_arquivo_id || fotos[0]?.id;
    const enviada = !!g.selecao_enviada_em;
    // "Baixar todas": abre a pasta do Drive, onde o Google gera um .zip com todas as fotos
    const pastaUrl = `https://drive.google.com/drive/folders/${idDaPasta(g.pasta_drive)}`;
    const baixarTudo = g.permitir_download ? `<a class="botao claro" href="${pastaUrl}" target="_blank" rel="noopener">↓ Baixar todas</a>` : "";
    res.send(pagina({ titulo: g.titulo, painel: false, corpo: `
      <header class="capa" style="${capa ? `background-image:url('${urlImagem(capa, 2400)}')` : ""}"><div><p class="sobre">${esc(config(db, "estudio_nome", "Léo & Mari Fotografia"))}</p><h1>${esc(g.titulo)}</h1>${g.subtitulo ? `<p>${esc(g.subtitulo)}</p>` : ""}<div class="acoes"><a class="botao claro" href="#fotos">Ver fotos</a>${baixarTudo}</div></div></header>
      <div class="barra" id="barra">${g.permitir_download ? `<a class="botao claro baixar-tudo" href="${pastaUrl}" target="_blank" rel="noopener">↓ Baixar todas</a>` : ""}<span><b id="contador">${fav.size}</b>${g.limite_selecao ? ` de ${g.limite_selecao}` : ""} favoritas</span>
        ${enviada ? "<span class='etiqueta fechado'>Seleção enviada ✓</span>" : `<button class="botao" id="enviar" ${fav.size ? "" : "disabled"}>Enviar seleção</button>`}</div>
      ${erro ? `<p class="erro centro">${esc(erro)}</p>` : ""}
      <section id="fotos" class="mosaico">${fotos.map((f, i) => `<figure data-id="${esc(f.id)}" data-nome="${esc(f.nome)}" data-i="${i}"><img loading="lazy" src="${urlImagem(f.id, 900)}" alt="${esc(f.nome)}">
        <button class="coracao ${fav.has(f.id) ? "on" : ""}" ${enviada ? "disabled" : ""} aria-label="Favoritar">❤</button>${g.permitir_download ? `<a class="baixar" href="${urlDownload(f.id)}" target="_blank" rel="noopener" aria-label="Baixar">↓</a>` : ""}</figure>`).join("")}</section>
      <div id="tela" class="tela" hidden><button class="fechar" aria-label="Fechar">×</button><button class="ant" aria-label="Anterior">‹</button><img alt=""><button class="prox" aria-label="Próxima">›</button></div>
      ${rodape(db)}
      <script>
        const T=${JSON.stringify(g.token)}, LIM=${g.limite_selecao || 0}, ENV=${enviada};
        const figs=[...document.querySelectorAll('#fotos figure')], cont=document.getElementById('contador'), btn=document.getElementById('enviar');
        const atual=()=>document.querySelectorAll('.coracao.on').length;
        document.getElementById('fotos').addEventListener('click',async e=>{
          const c=e.target.closest('.coracao'); const fig=e.target.closest('figure'); if(!fig) return;
          if(c){ if(ENV) return; const on=!c.classList.contains('on');
            if(on&&LIM&&atual()>=LIM){alert('Você já escolheu '+LIM+' fotos. Desmarque alguma para trocar.');return;}
            c.classList.toggle('on',on); cont.textContent=atual(); if(btn) btn.disabled=!atual();
            const r=await fetch('/g/'+T+'/favorita',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:fig.dataset.id,nome:fig.dataset.nome,on})});
            if(!r.ok){c.classList.toggle('on',!on);cont.textContent=atual();alert('Não foi possível salvar. Tente de novo.');} return; }
          if(e.target.closest('.baixar')) return; abrir(+fig.dataset.i);
        });
        const tela=document.getElementById('tela'), img=tela.querySelector('img'); let i=0;
        function abrir(n){i=(n+figs.length)%figs.length; img.src='https://lh3.googleusercontent.com/d/'+figs[i].dataset.id+'=w2000'; tela.hidden=false;}
        tela.querySelector('.fechar').onclick=()=>tela.hidden=true; tela.querySelector('.ant').onclick=()=>abrir(i-1); tela.querySelector('.prox').onclick=()=>abrir(i+1);
        document.addEventListener('keydown',e=>{if(tela.hidden)return; if(e.key==='Escape')tela.hidden=true; if(e.key==='ArrowLeft')abrir(i-1); if(e.key==='ArrowRight')abrir(i+1);});
        if(btn) btn.onclick=async()=>{ if(!confirm('Enviar sua seleção de '+atual()+' fotos? Depois de enviar, só o estúdio pode reabrir.'))return;
          const r=await fetch('/g/'+T+'/enviar',{method:'POST'}); if(r.ok) location.reload(); else alert('Não foi possível enviar. Tente de novo.'); };
      </script>` }));
  });

  r.post("/g/:token/senha", (req, res) => {
    const g = db.prepare("SELECT * FROM galerias WHERE token = ?").get(req.params.token);
    if (!g) return res.sendStatus(404);
    if (!podeTentar(`g:${g.id}:${req.ip}`)) return res.status(429).send(pagina({ titulo: "Aguarde", painel: false, corpo: "<p class='centro'>Muitas tentativas. Tente de novo em 15 minutos.</p>" }));
    if (g.pin && iguais(g.pin, String(req.body.pin || "").trim())) { liberar(res, g); return res.redirect(303, `/g/${g.token}`); }
    res.redirect(303, `/g/${g.token}?erro=1`);
  });

  r.post("/g/:token/favorita", (req, res) => {
    const g = db.prepare("SELECT * FROM galerias WHERE token = ?").get(req.params.token);
    if (!g || !liberada(req, g)) return res.sendStatus(403);
    if (g.selecao_enviada_em) return res.status(409).json({ erro: "Seleção já enviada." });
    const { id, nome, on } = req.body || {};
    if (typeof id !== "string" || !/^[A-Za-z0-9_-]{10,100}$/.test(id)) return res.sendStatus(400);
    if (on) {
      const n = db.prepare("SELECT COUNT(*) n FROM favoritas WHERE galeria_id = ?").get(g.id).n;
      if (g.limite_selecao && n >= g.limite_selecao) return res.status(409).json({ erro: "Limite atingido." });
      db.prepare("INSERT OR IGNORE INTO favoritas (galeria_id, arquivo_id, nome_arquivo) VALUES (?,?,?)").run(g.id, id, String(nome || id).slice(0, 200));
    } else db.prepare("DELETE FROM favoritas WHERE galeria_id = ? AND arquivo_id = ?").run(g.id, id);
    res.json({ ok: true });
  });

  r.post("/g/:token/enviar", (req, res) => {
    const g = db.prepare("SELECT * FROM galerias WHERE token = ?").get(req.params.token);
    if (!g || !liberada(req, g)) return res.sendStatus(403);
    db.prepare("UPDATE galerias SET selecao_enviada_em = datetime('now') WHERE id = ? AND selecao_enviada_em IS NULL").run(g.id);
    res.json({ ok: true });
  });

  // ───────── Orçamento ─────────
  r.get("/o/:token", (req, res) => {
    const o = db.prepare("SELECT o.*, c.nome cliente, c.tipo_servico, c.data_evento FROM orcamentos o JOIN clientes c ON c.id = o.cliente_id WHERE token = ?").get(req.params.token);
    if (!o) return res.status(404).send(pagina({ titulo: "Orçamento", painel: false, corpo: "<p class='centro'>Orçamento não encontrado.</p>" }));
    const t = totalOrcamento(o);
    const wa = config(db, "estudio_whatsapp").replace(/\D/g, "");
    res.send(pagina({ titulo: `Orçamento · ${o.cliente}`, painel: false, corpo: `<section class="documento">
      <p class="sobre">Orçamento</p><h1>${esc(o.cliente)}</h1><p>${esc(o.tipo_servico || "")}${o.data_evento ? ` · ${dataBR(o.data_evento)}` : ""}</p>
      ${t.itens.map((i) => `<div class="pacote"><div><h3>${esc(i.nome)}${i.quantidade > 1 ? ` <small>× ${i.quantidade}</small>` : ""}</h3>${i.descricao ? `<p>${esc(i.descricao)}</p>` : ""}${i.itens ? `<ul>${String(i.itens).split("\n").filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div><b>${reais(i.preco_centavos * (i.quantidade || 1))}</b></div>`).join("")}
      ${o.desconto_centavos ? `<p class="linha">Desconto <b>− ${reais(o.desconto_centavos)}</b></p>` : ""}<p class="linha total">Total <b>${reais(t.total)}</b></p>
      ${o.validade ? `<p><small>Válido até ${dataBR(o.validade)}.</small></p>` : ""}${o.observacoes ? `<p>${esc(o.observacoes)}</p>` : ""}
      ${o.status === "aceito" ? `<p class="etiqueta fechado">Orçamento aceito em ${dataBR(o.aceito_em)} ✓</p>` : `<form method="post" action="/o/${o.token}/aceitar"><button class="botao">Aceitar orçamento</button></form>`}
      ${wa ? `<a class="botao claro" href="https://wa.me/${wa}?text=${encodeURIComponent(`Olá! Vi o orçamento de ${o.cliente} e queria conversar.`)}" target="_blank">Falar no WhatsApp</a>` : ""}
      </section>${rodape(db)}` }));
  });
  r.post("/o/:token/aceitar", (req, res) => {
    const o = db.prepare("SELECT * FROM orcamentos WHERE token = ?").get(req.params.token);
    if (!o) return res.sendStatus(404);
    db.prepare("UPDATE orcamentos SET status = 'aceito', aceito_em = datetime('now') WHERE id = ? AND status != 'aceito'").run(o.id);
    res.redirect(303, `/o/${o.token}`);
  });

  // ───────── Contrato ─────────
  const registroAssinaturas = (k) => `<div class="assinatura"><h2>Registro de assinaturas</h2>
      <p><b>CONTRATANTE:</b> ${esc(k.assinatura_nome)}, CPF ${esc(k.assinatura_cpf)} · ${esc(k.assinado_em)} (UTC) · IP ${esc(k.assinatura_ip)}<br>
      Uso de imagens no portfólio (cláusula 13.3): <b>${k.autoriza_portfolio ? "AUTORIZO" : "NÃO AUTORIZO"}</b></p>
      ${k.contratada_assinado_em ? `<p><b>CONTRATADA:</b> ${esc(k.contratada_nome)} · ${esc(k.contratada_assinado_em)} (UTC)</p>` : "<p><small>Aguardando assinatura da CONTRATADA.</small></p>"}
      <p><small>Código de verificação (SHA-256 do texto): ${esc(k.hash_sha256)}</small></p></div>`;

  r.get("/c/:token", (req, res) => {
    const k = db.prepare("SELECT * FROM contratos WHERE token = ?").get(req.params.token);
    if (!k) return res.status(404).send(pagina({ titulo: "Contrato", painel: false, corpo: "<p class='centro'>Contrato não encontrado.</p>" }));
    const assinado = k.status === "assinado";
    res.send(pagina({ titulo: "Contrato", painel: false, corpo: `<section class="documento contrato"><pre>${esc(k.texto)}</pre>
      ${assinado ? `${registroAssinaturas(k)}
        <div class="acoes-doc"><a class="botao" href="/c/${k.token}/pdf" target="_blank">Baixar PDF do contrato</a></div>
        <details class="assinatura"${k.govbr_arquivo ? "" : " open"}><summary>Assinar também com gov.br (opcional, validade reforçada)</summary>
          ${k.govbr_arquivo ? `<p class="etiqueta fechado">PDF assinado com gov.br recebido em ${esc(k.govbr_enviado_em)} ✓</p>` : `
          <ol><li>Toque em <b>Baixar PDF do contrato</b> (acima) e salve o arquivo.</li>
          <li>Abra <a href="https://assinador.iti.br" target="_blank" rel="noopener">assinador.iti.br</a> e entre com sua conta gov.br (nível prata ou ouro).</li>
          <li>Envie o PDF, posicione a assinatura e confirme com o código enviado ao seu celular. Baixe o PDF assinado.</li>
          <li>Envie aqui o PDF assinado:</li></ol>
          <form id="govbr"><input type="file" accept="application/pdf" required><button class="botao">Enviar PDF assinado</button><p id="govbr-msg"></p></form>
          <script>document.getElementById('govbr').onsubmit=async e=>{e.preventDefault();const f=e.target.querySelector('input').files[0],m=document.getElementById('govbr-msg');
            if(!f)return; if(f.size>15e6){m.textContent='Arquivo maior que 15 MB.';return;} m.textContent='Enviando…';
            const r=await fetch('/c/${k.token}/govbr',{method:'POST',headers:{'Content-Type':'application/pdf'},body:f}); m.textContent=r.ok?'Recebido! Obrigado.':'Não foi possível enviar: '+(await r.text()); if(r.ok)setTimeout(()=>location.reload(),1200);};</script>`}
          <p><small>Qualquer pessoa pode conferir a assinatura gov.br em <a href="https://validar.iti.gov.br" target="_blank" rel="noopener">validar.iti.gov.br</a>.</small></p>
        </details>`
      : `<form method="post" action="/c/${k.token}/assinar" class="assinatura"><h2>Assinar contrato</h2>
        <label>Nome completo<input name="nome" required></label><label>CPF<input name="cpf" required inputmode="numeric"></label>
        <fieldset><legend>Uso das imagens no portfólio da CONTRATADA (cláusula 13.3)</legend>
          <label class="check"><input type="radio" name="portfolio" value="sim" required> <b>AUTORIZO</b> o uso de imagens dos contratantes em portfólio, site, redes sociais, mostras e materiais institucionais.</label>
          <label class="check"><input type="radio" name="portfolio" value="nao"> <b>NÃO AUTORIZO</b> o uso público das imagens dos contratantes.</label></fieldset>
        <label class="check"><input type="checkbox" name="concordo" required> Li e concordo com todas as cláusulas deste contrato.</label>
        ${req.query.erro ? `<p class="erro">${esc(req.query.erro)}</p>` : ""}<button class="botao">Assinar</button></form>`}
      </section>${rodape(db)}` }));
  });

  r.post("/c/:token/assinar", (req, res) => {
    const k = db.prepare("SELECT * FROM contratos WHERE token = ?").get(req.params.token);
    if (!k) return res.sendStatus(404);
    if (k.status === "assinado") return res.redirect(303, `/c/${k.token}`);
    const nome = String(req.body.nome || "").trim();
    const cpf = String(req.body.cpf || "").replace(/\D/g, "");
    const portfolio = req.body.portfolio === "sim" ? 1 : req.body.portfolio === "nao" ? 0 : null;
    const erro = !req.body.concordo ? "Marque que leu e concorda." : portfolio === null ? "Escolha se autoriza ou não o uso das imagens no portfólio." : nome.split(/\s+/).length < 2 ? "Informe o nome completo." : !cpfValido(cpf) ? "CPF inválido." : hashTexto(k.texto) !== k.hash_sha256 ? "O contrato foi alterado. Peça um novo link ao estúdio." : "";
    if (erro) return res.redirect(303, `/c/${k.token}?erro=${encodeURIComponent(erro)}`);
    const cpfFmt = cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    db.prepare("UPDATE contratos SET status='assinado', assinatura_nome=?, assinatura_cpf=?, assinatura_ip=?, assinatura_navegador=?, autoriza_portfolio=?, assinado_em=datetime('now') WHERE id=? AND status != 'assinado'")
      .run(nome, cpfFmt, req.ip, String(req.get("user-agent") || "").slice(0, 300), portfolio, k.id);
    db.prepare("UPDATE clientes SET status = 'fechado' WHERE id = ? AND status IN ('lead','orcamento')").run(k.cliente_id);
    res.redirect(303, `/c/${k.token}`);
  });

  r.get("/c/:token/pdf", (req, res) => {
    const k = db.prepare("SELECT * FROM contratos WHERE token = ?").get(req.params.token);
    if (!k) return res.sendStatus(404);
    res.set({ "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="contrato-${k.id}.pdf"` });
    gerarPdfContrato(k, { estudio: config(db, "estudio_nome", "Léo & Mari Fotografia"), url: `${req.protocol}://${req.get("host")}/c/${k.token}` }).pipe(res);
  });

  r.post("/c/:token/govbr", express.raw({ type: "application/pdf", limit: "15mb" }), (req, res) => {
    const k = db.prepare("SELECT * FROM contratos WHERE token = ?").get(req.params.token);
    if (!k) return res.sendStatus(404);
    if (k.status !== "assinado") return res.status(409).send("Assine o contrato antes de enviar o PDF do gov.br.");
    if (!Buffer.isBuffer(req.body) || req.body.subarray(0, 5).toString() !== "%PDF-") return res.status(400).send("Envie um arquivo PDF.");
    const pasta = join(dirname(process.env.DB_PATH || "dados/studio.db"), "contratos");
    mkdirSync(pasta, { recursive: true });
    const arquivo = join(pasta, `${k.id}-govbr.pdf`);
    writeFileSync(arquivo, req.body);
    db.prepare("UPDATE contratos SET govbr_arquivo = ?, govbr_enviado_em = datetime('now') WHERE id = ?").run(arquivo, k.id);
    res.send("ok");
  });

  return r;
}
