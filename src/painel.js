import { Router } from "express";
import { STATUS_CLIENTE, codigoGaleria, config, novoToken, salvarConfig } from "./db.js";
import { esc, pagina, reais, paraCentavos, dataBR } from "./html.js";
import { preencherContrato, hashTexto, totalOrcamento, dadosIniciais } from "./contratos.js";
import { CAMPOS_CONTRATO } from "./contrato-modelo.js";
import { idDaPasta, listarFotos, urlImagem } from "./drive.js";

const base = (req) => `${req.protocol}://${req.get("host")}`;
const campo = (rotulo, nome, valor = "", tipo = "text", extra = "") =>
  `<label>${rotulo}<input type="${tipo}" name="${nome}" value="${esc(valor)}" ${extra}></label>`;
const linkCopiar = (url) => `<div class="copiar"><input readonly value="${esc(url)}"><button type="button" onclick="navigator.clipboard.writeText(this.previousElementSibling.value);this.textContent='Copiado!'">Copiar link</button><a href="${esc(url)}" target="_blank">Abrir</a></div>`;

export function rotasPainel(db) {
  const r = Router();

  // ───────── Início ─────────
  r.get("/", (req, res) => {
    const porStatus = db.prepare("SELECT status, COUNT(*) n FROM clientes GROUP BY status").all();
    const proximos = db.prepare("SELECT * FROM clientes WHERE data_evento >= date('now') AND status IN ('fechado','orcamento') ORDER BY data_evento LIMIT 8").all();
    const selecoes = db.prepare("SELECT g.*, (SELECT COUNT(*) FROM favoritas f WHERE f.galeria_id = g.id) n FROM galerias g WHERE selecao_enviada_em IS NOT NULL ORDER BY selecao_enviada_em DESC LIMIT 5").all();
    const assinados = db.prepare("SELECT c.*, cl.nome FROM contratos c JOIN clientes cl ON cl.id = c.cliente_id WHERE c.status = 'assinado' ORDER BY assinado_em DESC LIMIT 5").all();
    res.send(pagina({ titulo: "Painel", ativo: "/painel", corpo: `
      <h1>Olá, Léo &amp; Mari</h1>
      <div class="cards">${Object.entries(STATUS_CLIENTE).map(([k, v]) => `<a class="card" href="/painel/clientes?status=${k}"><b>${porStatus.find((p) => p.status === k)?.n || 0}</b><span>${v}</span></a>`).join("")}</div>
      <section><h2>Próximos eventos</h2>${proximos.length ? `<table>${proximos.map((c) => `<tr><td>${dataBR(c.data_evento)}</td><td><a href="/painel/clientes/${c.id}">${esc(c.nome)}</a></td><td>${esc(c.tipo_servico || "")}</td><td>${esc(c.local_evento || "")}</td></tr>`).join("")}</table>` : "<p class='vazio'>Nenhum evento agendado.</p>"}</section>
      <section><h2>Seleções de fotos recebidas</h2>${selecoes.length ? selecoes.map((g) => `<p><a href="/painel/galerias/${g.id}">${esc(g.titulo)}</a> · ${g.n} fotos · ${dataBR(g.selecao_enviada_em)}</p>`).join("") : "<p class='vazio'>Nenhuma ainda.</p>"}</section>
      <section><h2>Contratos assinados</h2>${assinados.length ? assinados.map((c) => `<p><a href="/painel/clientes/${c.cliente_id}">${esc(c.nome)}</a> · ${dataBR(c.assinado_em)}</p>`).join("") : "<p class='vazio'>Nenhum ainda.</p>"}</section>` }));
  });

  // ───────── Clientes ─────────
  r.get("/clientes", (req, res) => {
    const filtro = req.query.status && STATUS_CLIENTE[req.query.status] ? req.query.status : null;
    const busca = String(req.query.q || "").trim();
    const lista = db.prepare(`SELECT * FROM clientes WHERE (? IS NULL OR status = ?) AND (? = '' OR nome LIKE ? OR telefone LIKE ?) ORDER BY COALESCE(data_evento, '9999') , nome`).all(filtro, filtro, busca, `%${busca}%`, `%${busca}%`);
    res.send(pagina({ titulo: "Clientes", ativo: "/painel/clientes", corpo: `
      <div class="titulo"><h1>Clientes</h1><a class="botao" href="/painel/clientes/novo">+ Novo cliente</a></div>
      <form class="filtros"><input name="q" placeholder="Buscar nome ou telefone" value="${esc(busca)}"><select name="status"><option value="">Todos</option>${Object.entries(STATUS_CLIENTE).map(([k, v]) => `<option value="${k}" ${k === filtro ? "selected" : ""}>${v}</option>`).join("")}</select><button>Filtrar</button></form>
      ${lista.length ? `<table><tr><th>Nome</th><th>Evento</th><th>Data</th><th>Status</th></tr>${lista.map((c) => `<tr><td><a href="/painel/clientes/${c.id}">${esc(c.nome)}</a><small>${esc(c.telefone || "")}</small></td><td>${esc(c.tipo_servico || "")}</td><td>${dataBR(c.data_evento)}</td><td><span class="etiqueta ${c.status}">${STATUS_CLIENTE[c.status]}</span></td></tr>`).join("")}</table>` : "<p class='vazio'>Nenhum cliente encontrado.</p>"}` }));
  });

  const formCliente = (c = {}) => `
    <form method="post" class="grade">
      ${campo("Nome", "nome", c.nome, "text", "required")}${campo("Telefone/WhatsApp", "telefone", c.telefone)}${campo("E-mail", "email", c.email, "email")}${campo("CPF", "cpf", c.cpf)}
      ${campo("Endereço", "endereco", c.endereco)}${campo("Tipo de serviço", "tipo_servico", c.tipo_servico, "text", 'placeholder="Casamento, ensaio, Natal…"')}${campo("Data do evento", "data_evento", c.data_evento, "date")}${campo("Local do evento", "local_evento", c.local_evento)}
      <label>Status<select name="status">${Object.entries(STATUS_CLIENTE).map(([k, v]) => `<option value="${k}" ${k === (c.status || "lead") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="largo">Observações<textarea name="observacoes" rows="3">${esc(c.observacoes)}</textarea></label>
      <button class="botao">Salvar</button></form>`;
  const dadosCliente = (b) => [b.nome, b.telefone, b.email, b.cpf, b.endereco, b.tipo_servico, b.data_evento || null, b.local_evento, STATUS_CLIENTE[b.status] ? b.status : "lead", b.observacoes];

  r.get("/clientes/novo", (req, res) => res.send(pagina({ titulo: "Novo cliente", ativo: "/painel/clientes", corpo: `<h1>Novo cliente</h1>${formCliente()}` })));
  r.post("/clientes/novo", (req, res) => {
    if (!String(req.body.nome || "").trim()) return res.status(400).send(pagina({ titulo: "Erro", corpo: "<p>Informe o nome.</p>" }));
    const id = db.prepare("INSERT INTO clientes (nome, telefone, email, cpf, endereco, tipo_servico, data_evento, local_evento, status, observacoes) VALUES (?,?,?,?,?,?,?,?,?,?)").run(...dadosCliente(req.body)).lastInsertRowid;
    res.redirect(303, `/painel/clientes/${id}`);
  });

  r.get("/clientes/:id", (req, res) => {
    const c = db.prepare("SELECT * FROM clientes WHERE id = ?").get(req.params.id);
    if (!c) return res.status(404).send(pagina({ titulo: "Não encontrado", corpo: "<p>Cliente não encontrado.</p>" }));
    const orcs = db.prepare("SELECT * FROM orcamentos WHERE cliente_id = ? ORDER BY id DESC").all(c.id);
    const conts = db.prepare("SELECT * FROM contratos WHERE cliente_id = ? ORDER BY id DESC").all(c.id);
    const gals = db.prepare("SELECT * FROM galerias WHERE cliente_id = ? ORDER BY id DESC").all(c.id);
    const pacotes = db.prepare("SELECT * FROM pacotes WHERE ativo = 1 ORDER BY preco_centavos").all();
    const wa = c.telefone ? `https://wa.me/55${String(c.telefone).replace(/\D/g, "").replace(/^55/, "")}` : null;
    res.send(pagina({ titulo: c.nome, ativo: "/painel/clientes", corpo: `
      <div class="titulo"><h1>${esc(c.nome)}</h1>${wa ? `<a class="botao claro" href="${wa}" target="_blank">WhatsApp</a>` : ""}</div>
      <details><summary>Dados do cliente</summary>${formCliente(c)}</details>
      <section><h2>Orçamentos</h2>
        ${orcs.map((o) => { const t = totalOrcamento(o); return `<div class="item"><b>${reais(t.total)}</b> · ${o.status === "aceito" ? `<span class="etiqueta fechado">Aceito em ${dataBR(o.aceito_em)}</span>` : "<span class='etiqueta orcamento'>Enviado</span>"} ${linkCopiar(`${base(req)}/o/${o.token}`)}</div>`; }).join("") || "<p class='vazio'>Nenhum orçamento.</p>"}
        ${pacotes.length ? `<form method="post" action="/painel/clientes/${c.id}/orcamento" class="grade">
          <fieldset class="largo"><legend>Pacotes</legend>${pacotes.map((p) => `<label class="check"><input type="number" min="0" value="0" name="qtd_${p.id}"> ${esc(p.nome)} · ${reais(p.preco_centavos)}</label>`).join("")}</fieldset>
          ${campo("Item avulso (descrição)", "avulso_nome")}${campo("Valor do item avulso (R$)", "avulso_valor")}${campo("Desconto (R$)", "desconto")}${campo("Válido até", "validade", "", "date")}
          <label class="largo">Observações<textarea name="observacoes" rows="2"></textarea></label><button class="botao">Gerar orçamento</button></form>` : `<p>Cadastre seus <a href="/painel/pacotes">pacotes</a> para gerar orçamentos.</p>`}
      </section>
      <section><h2>Contratos</h2>
        ${conts.map((k) => `<div class="item">${k.status === "assinado" ? `<span class="etiqueta fechado">Contratante assinou: ${esc(k.assinatura_nome)} · ${esc(k.assinado_em)} · Portfólio: ${k.autoriza_portfolio ? "AUTORIZA" : "NÃO autoriza"}</span>` : "<span class='etiqueta orcamento'>Aguardando assinatura do cliente</span>"}
          ${k.contratada_assinado_em ? `<span class="etiqueta fechado">Contratada assinou · ${esc(k.contratada_assinado_em)}</span>` : k.status === "assinado" ? `<form method="post" action="/painel/contratos/${k.id}/assinar" style="display:inline"><button class="botao">Assinar como CONTRATADA</button></form>` : ""}
          ${k.govbr_arquivo ? `<span class="etiqueta fechado">PDF assinado no gov.br recebido · <a href="/painel/contratos/${k.id}/govbr">baixar</a></span>` : ""}
          ${linkCopiar(`${base(req)}/c/${k.token}`)}<a class="link" href="/c/${k.token}/pdf" target="_blank">PDF</a></div>`).join("") || "<p class='vazio'>Nenhum contrato.</p>"}
        <a class="botao" href="/painel/clientes/${c.id}/contrato">Gerar contrato</a>
      </section>
      <section><h2>Galerias</h2>
        ${gals.map((g) => `<div class="item"><a href="/painel/galerias/${g.id}">${esc(g.titulo)}</a> ${linkCopiar(`${base(req)}/g/${g.token}`)}</div>`).join("") || "<p class='vazio'>Nenhuma galeria.</p>"}
        <a class="botao claro" href="/painel/galerias/nova?cliente=${c.id}">+ Nova galeria</a>
      </section>
      <form method="post" action="/painel/clientes/${c.id}/excluir" onsubmit="return confirm('Excluir este cliente e tudo dele?')"><button class="link perigo">Excluir cliente</button></form>` }));
  });

  r.post("/clientes/:id", (req, res) => {
    db.prepare("UPDATE clientes SET nome=?, telefone=?, email=?, cpf=?, endereco=?, tipo_servico=?, data_evento=?, local_evento=?, status=?, observacoes=? WHERE id=?").run(...dadosCliente(req.body), req.params.id);
    res.redirect(303, `/painel/clientes/${req.params.id}`);
  });
  r.post("/clientes/:id/excluir", (req, res) => {
    db.prepare("DELETE FROM clientes WHERE id = ?").run(req.params.id);
    res.redirect(303, "/painel/clientes");
  });

  r.post("/clientes/:id/orcamento", (req, res) => {
    const pacotes = db.prepare("SELECT * FROM pacotes WHERE ativo = 1").all();
    const itens = pacotes
      .map((p) => ({ nome: p.nome, descricao: p.descricao, itens: p.itens, preco_centavos: p.preco_centavos, quantidade: Math.max(0, parseInt(req.body[`qtd_${p.id}`], 10) || 0) }))
      .filter((i) => i.quantidade > 0);
    const av = paraCentavos(req.body.avulso_valor);
    if (String(req.body.avulso_nome || "").trim() && av > 0) itens.push({ nome: req.body.avulso_nome.trim(), preco_centavos: av, quantidade: 1 });
    if (!itens.length) return res.status(400).send(pagina({ titulo: "Erro", corpo: "<p>Escolha ao menos um pacote ou item.</p><a href='javascript:history.back()'>Voltar</a>" }));
    db.prepare("INSERT INTO orcamentos (cliente_id, token, itens_json, desconto_centavos, validade, observacoes) VALUES (?,?,?,?,?,?)").run(req.params.id, novoToken(), JSON.stringify(itens), paraCentavos(req.body.desconto), req.body.validade || null, req.body.observacoes || null);
    db.prepare("UPDATE clientes SET status = 'orcamento' WHERE id = ? AND status = 'lead'").run(req.params.id);
    res.redirect(303, `/painel/clientes/${req.params.id}`);
  });

  // Formulário do contrato: vem preenchido com o cadastro e o último orçamento; vocês completam e geram o link.
  r.get("/clientes/:id/contrato", (req, res) => {
    const c = db.prepare("SELECT * FROM clientes WHERE id = ?").get(req.params.id);
    if (!c) return res.sendStatus(404);
    const orc = db.prepare("SELECT * FROM orcamentos WHERE cliente_id = ? ORDER BY (status = 'aceito') DESC, id DESC LIMIT 1").get(c.id);
    const d = dadosIniciais(c, orc);
    res.send(pagina({ titulo: "Gerar contrato", ativo: "/painel/clientes", corpo: `<h1>Contrato · ${esc(c.nome)}</h1>
      <p>Confiram e completem os dados. O sinal e o restante são calculados sozinhos; o restante vence 15 dias antes do evento.</p>
      <form method="post" class="grade">${CAMPOS_CONTRATO.map(([k, rotulo, tipo]) => campo(rotulo, k, d[k] || "", tipo, k === "noiva.nome" || k === "valor.total" ? "required" : "")).join("")}
      <button class="botao">Gerar contrato e link para assinar</button></form>` }));
  });
  r.post("/clientes/:id/contrato", (req, res) => {
    const c = db.prepare("SELECT * FROM clientes WHERE id = ?").get(req.params.id);
    if (!c) return res.sendStatus(404);
    const dados = Object.fromEntries(CAMPOS_CONTRATO.map(([k]) => [k, String(req.body[k] ?? "").trim().slice(0, 300)]));
    const texto = preencherContrato(db, dados);
    db.prepare("INSERT INTO contratos (cliente_id, token, texto, hash_sha256, dados_json) VALUES (?,?,?,?,?)").run(c.id, novoToken(), texto, hashTexto(texto), JSON.stringify(dados));
    res.redirect(303, `/painel/clientes/${c.id}`);
  });
  r.post("/contratos/:id/assinar", (req, res) => {
    const k = db.prepare("SELECT * FROM contratos WHERE id = ?").get(req.params.id);
    if (!k || k.status !== "assinado") return res.sendStatus(409);
    db.prepare("UPDATE contratos SET contratada_nome = ?, contratada_ip = ?, contratada_assinado_em = datetime('now') WHERE id = ? AND contratada_assinado_em IS NULL")
      .run(config(db, "estudio_razao", "CONTRATADA"), req.ip, k.id);
    res.redirect(303, `/painel/clientes/${k.cliente_id}`);
  });
  r.get("/contratos/:id/govbr", (req, res) => {
    const k = db.prepare("SELECT * FROM contratos WHERE id = ?").get(req.params.id);
    if (!k?.govbr_arquivo) return res.sendStatus(404);
    res.download(k.govbr_arquivo, `contrato-${k.id}-assinado-govbr.pdf`);
  });

  // ───────── Pacotes ─────────
  r.get("/pacotes", (req, res) => {
    const lista = db.prepare("SELECT * FROM pacotes ORDER BY ativo DESC, preco_centavos").all();
    res.send(pagina({ titulo: "Pacotes", ativo: "/painel/pacotes", corpo: `<h1>Pacotes</h1>
      ${lista.map((p) => `<form method="post" action="/painel/pacotes/${p.id}" class="grade item ${p.ativo ? "" : "inativo"}">${campo("Nome", "nome", p.nome)}${campo("Preço (R$)", "preco", (p.preco_centavos / 100).toFixed(2).replace(".", ","))}${campo("Descrição curta", "descricao", p.descricao)}<label class="largo">O que inclui (um por linha)<textarea name="itens" rows="3">${esc(p.itens)}</textarea></label><label class="check"><input type="checkbox" name="ativo" ${p.ativo ? "checked" : ""}> Ativo</label><button class="botao">Salvar</button></form>`).join("")}
      <h2>Novo pacote</h2><form method="post" action="/painel/pacotes" class="grade">${campo("Nome", "nome", "", "text", "required")}${campo("Preço (R$)", "preco", "", "text", "required")}${campo("Descrição curta", "descricao")}<label class="largo">O que inclui (um por linha)<textarea name="itens" rows="3"></textarea></label><button class="botao">Adicionar</button></form>` }));
  });
  r.post("/pacotes", (req, res) => {
    db.prepare("INSERT INTO pacotes (nome, preco_centavos, descricao, itens) VALUES (?,?,?,?)").run(req.body.nome, paraCentavos(req.body.preco), req.body.descricao, req.body.itens);
    res.redirect(303, "/painel/pacotes");
  });
  r.post("/pacotes/:id", (req, res) => {
    db.prepare("UPDATE pacotes SET nome=?, preco_centavos=?, descricao=?, itens=?, ativo=? WHERE id=?").run(req.body.nome, paraCentavos(req.body.preco), req.body.descricao, req.body.itens, req.body.ativo ? 1 : 0, req.params.id);
    res.redirect(303, "/painel/pacotes");
  });

  // ───────── Galerias ─────────
  r.get("/galerias", (req, res) => {
    const lista = db.prepare("SELECT g.*, c.nome cliente, (SELECT COUNT(*) FROM favoritas f WHERE f.galeria_id = g.id) fav FROM galerias g LEFT JOIN clientes c ON c.id = g.cliente_id ORDER BY g.id DESC").all();
    res.send(pagina({ titulo: "Galerias", ativo: "/painel/galerias", corpo: `<div class="titulo"><h1>Galerias</h1><a class="botao" href="/painel/galerias/nova">+ Nova galeria</a></div>
      ${lista.length ? `<table><tr><th>Galeria</th><th>Cliente</th><th>Favoritas</th><th>Seleção</th></tr>${lista.map((g) => `<tr><td><a href="/painel/galerias/${g.id}">${esc(g.titulo)}</a></td><td>${esc(g.cliente || "")}</td><td>${g.fav}</td><td>${g.selecao_enviada_em ? `<span class="etiqueta fechado">Enviada ${dataBR(g.selecao_enviada_em)}</span>` : "—"}</td></tr>`).join("")}</table>` : "<p class='vazio'>Nenhuma galeria ainda.</p>"}` }));
  });

  const formGaleria = (g = {}, clientes = [], clienteId = "") => `<form method="post" class="grade">
    ${campo("Título (ex.: Ana & Pedro)", "titulo", g.titulo, "text", "required")}${campo("Subtítulo (ex.: Casamento · 24.10.2026)", "subtitulo", g.subtitulo)}
    <label class="largo">Link da pasta do Google Drive<input name="pasta_drive" value="${esc(g.pasta_drive)}" required placeholder="https://drive.google.com/drive/folders/..."><small>A pasta precisa estar compartilhada como “qualquer pessoa com o link”.</small></label>
    <label>Cliente<select name="cliente_id"><option value="">—</option>${clientes.map((c) => `<option value="${c.id}" ${String(c.id) === String(g.cliente_id ?? clienteId) ? "selected" : ""}>${esc(c.nome)}</option>`).join("")}</select></label>
    ${campo("PIN de acesso (opcional, 4 a 8 números)", "pin", g.pin, "text", 'inputmode="numeric" pattern="[0-9]{4,8}"')}${campo("Limite de fotos na seleção (opcional)", "limite_selecao", g.limite_selecao, "number", 'min="1"')}
    <label class="check"><input type="checkbox" name="permitir_download" ${g.permitir_download === 0 ? "" : "checked"}> Permitir download</label>
    <button class="botao">Salvar galeria</button></form>`;

  r.get("/galerias/nova", (req, res) => {
    const clientes = db.prepare("SELECT id, nome FROM clientes ORDER BY nome").all();
    res.send(pagina({ titulo: "Nova galeria", ativo: "/painel/galerias", corpo: `<h1>Nova galeria</h1>${formGaleria({}, clientes, req.query.cliente)}` }));
  });
  const dadosGaleria = (b) => [b.titulo, b.subtitulo || null, b.pasta_drive, b.cliente_id || null, /^\d{4,8}$/.test(b.pin || "") ? b.pin : null, parseInt(b.limite_selecao, 10) || null, b.permitir_download ? 1 : 0];
  r.post("/galerias/nova", async (req, res) => {
    if (!idDaPasta(req.body.pasta_drive)) return res.status(400).send(pagina({ titulo: "Erro", corpo: "<p>Link da pasta do Drive inválido.</p><a href='javascript:history.back()'>Voltar</a>" }));
    const id = db.prepare("INSERT INTO galerias (titulo, subtitulo, pasta_drive, cliente_id, pin, limite_selecao, permitir_download, token, codigo) VALUES (?,?,?,?,?,?,?,?,?)").run(...dadosGaleria(req.body), novoToken(), codigoGaleria(req.body.titulo)).lastInsertRowid;
    res.redirect(303, `/painel/galerias/${id}`);
  });

  r.get("/galerias/:id", async (req, res) => {
    const g = db.prepare("SELECT * FROM galerias WHERE id = ?").get(req.params.id);
    if (!g) return res.sendStatus(404);
    const clientes = db.prepare("SELECT id, nome FROM clientes ORDER BY nome").all();
    const fav = db.prepare("SELECT * FROM favoritas WHERE galeria_id = ? ORDER BY nome_arquivo").all(g.id);
    let fotos = [], erro = "";
    try { fotos = await listarFotos(g.pasta_drive, { forcar: req.query.atualizar === "1" }); } catch (e) { erro = e.message; }
    const nomesSemExt = fav.map((f) => f.nome_arquivo.replace(/\.[^.]+$/, ""));
    res.send(pagina({ titulo: g.titulo, ativo: "/painel/galerias", corpo: `
      <div class="titulo"><h1>${esc(g.titulo)}</h1><a class="botao claro" href="/g/${g.token}" target="_blank">Ver como o cliente</a></div>
      ${linkCopiar(`${base(req)}/g/${g.token}`)}<p>Área do cliente (${esc(base(req))}/cliente): código <b>${esc(g.codigo)}</b>${g.pin ? ` · senha <b>${esc(g.pin)}</b>` : " · <span class='erro'>defina uma senha para entrar pela Área do cliente</span>"}</p>
      <section><h2>Seleção do cliente (${fav.length}${g.limite_selecao ? ` de ${g.limite_selecao}` : ""})</h2>
        ${g.selecao_enviada_em ? `<p class="etiqueta fechado">Seleção enviada em ${dataBR(g.selecao_enviada_em)}</p>` : "<p>O cliente ainda não enviou a seleção (as favoritas aparecem aqui conforme ele marca).</p>"}
        ${fav.length ? `<label>Nomes para filtrar no Lightroom (cole na busca por nome de arquivo)<textarea readonly rows="3">${esc(nomesSemExt.join(", "))}</textarea></label>` : ""}
        ${g.selecao_enviada_em ? `<form method="post" action="/painel/galerias/${g.id}/reabrir"><button class="link">Reabrir seleção para o cliente</button></form>` : ""}
      </section>
      <section><h2>Capa e fotos (${fotos.length}) <a class="link" href="?atualizar=1">atualizar do Drive</a></h2>
        ${erro ? `<p class="erro">${esc(erro)}</p>` : ""}
        <form method="post" action="/painel/galerias/${g.id}/capa" class="miniaturas">${fotos.map((f) => `<button name="capa" value="${f.id}" class="${f.id === g.capa_arquivo_id ? "escolhida" : ""}" title="Usar como capa"><img loading="lazy" src="${urlImagem(f.id, 300)}" alt="${esc(f.nome)}"></button>`).join("")}</form>
        <small>Toque numa foto para usar como capa.</small>
      </section>
      <details><summary>Editar galeria</summary>${formGaleria(g, clientes)}</details>` }));
  });
  r.post("/galerias/:id", (req, res) => {
    if (!idDaPasta(req.body.pasta_drive)) return res.status(400).send(pagina({ titulo: "Erro", corpo: "<p>Link da pasta do Drive inválido.</p>" }));
    db.prepare("UPDATE galerias SET titulo=?, subtitulo=?, pasta_drive=?, cliente_id=?, pin=?, limite_selecao=?, permitir_download=? WHERE id=?").run(...dadosGaleria(req.body), req.params.id);
    res.redirect(303, `/painel/galerias/${req.params.id}`);
  });
  r.post("/galerias/:id/capa", (req, res) => {
    db.prepare("UPDATE galerias SET capa_arquivo_id = ? WHERE id = ?").run(String(req.body.capa || "").slice(0, 100), req.params.id);
    res.redirect(303, `/painel/galerias/${req.params.id}`);
  });
  r.post("/galerias/:id/reabrir", (req, res) => {
    db.prepare("UPDATE galerias SET selecao_enviada_em = NULL WHERE id = ?").run(req.params.id);
    res.redirect(303, `/painel/galerias/${req.params.id}`);
  });

  // ───────── Configurações ─────────
  r.get("/config", (req, res) => {
    const v = (k, p = "") => config(db, k, p);
    res.send(pagina({ titulo: "Configurações", ativo: "/painel/config", corpo: `<h1>Configurações</h1>
      <form method="post" class="grade">
        ${campo("Nome do estúdio", "estudio_nome", v("estudio_nome", "Léo & Mari Fotografia"))}${campo("Razão social / nome no contrato", "estudio_razao", v("estudio_razao"))}${campo("CNPJ/CPF", "estudio_documento", v("estudio_documento"))}
        ${campo("Endereço", "estudio_endereco", v("estudio_endereco"))}${campo("Cidade", "estudio_cidade", v("estudio_cidade", "Ipatinga/MG"))}${campo("Telefone (contrato)", "estudio_telefone", v("estudio_telefone"))}${campo("E-mail (contrato)", "estudio_email", v("estudio_email"))}${campo("Chave PIX (contrato)", "estudio_pix", v("estudio_pix"))}
        ${campo("WhatsApp do estúdio (com DDD)", "estudio_whatsapp", v("estudio_whatsapp"))}${campo("Instagram", "estudio_instagram", v("estudio_instagram", "@leo_ofotografo · @mari_afotografa"))}
        <label class="largo">Modelo de contrato <small>Campos preenchidos no formulário "Gerar contrato": {{noiva.nome}}, {{noivo.nome}}, {{evento.data}}, {{valor.total}}, {{valor.sinal}}… e do estúdio: {{estudio.razao}}, {{estudio.documento}}, {{estudio.pix}}. Linhas "- Campo: {{x}}" vazias somem do contrato.</small><textarea name="contrato_modelo" rows="22">${esc(v("contrato_modelo"))}</textarea></label>
        <button class="botao">Salvar</button></form>` }));
  });
  r.post("/config", (req, res) => {
    for (const k of ["estudio_nome", "estudio_razao", "estudio_documento", "estudio_endereco", "estudio_cidade", "estudio_telefone", "estudio_email", "estudio_pix", "estudio_whatsapp", "estudio_instagram", "contrato_modelo"]) {
      if (typeof req.body[k] === "string") salvarConfig(db, k, req.body[k]);
    }
    res.redirect(303, "/painel/config");
  });

  return r;
}
