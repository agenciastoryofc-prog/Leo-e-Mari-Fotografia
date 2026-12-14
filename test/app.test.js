import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirBanco, codigoGaleria } from "../src/db.js";
import { criarApp } from "../src/server.js";
import { cpfValido, hashTexto, preencherContrato } from "../src/contratos.js";
import { idDaPasta, lerVisualizacaoPublica } from "../src/drive.js";
import { paraCentavos } from "../src/html.js";

process.env.ADMIN_PASSWORD = "senha-teste";
process.env.SESSION_SECRET = "segredo-teste";

async function servidor() {
  const db = abrirBanco(":memory:");
  const srv = criarApp(db).listen(0);
  await new Promise((r) => srv.once("listening", r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  let cookie = "";
  const req = async (caminho, { metodo = "GET", form, json, semCookie } = {}) => {
    const headers = {};
    if (cookie && !semCookie) headers.cookie = cookie;
    let body;
    if (form) { headers["content-type"] = "application/x-www-form-urlencoded"; body = new URLSearchParams(form).toString(); }
    if (json) { headers["content-type"] = "application/json"; body = JSON.stringify(json); }
    const r = await fetch(base + caminho, { method: metodo, headers, body, redirect: "manual" });
    const sc = r.headers.getSetCookie?.() || [];
    if (sc.length && !semCookie) cookie = [cookie, ...sc.map((c) => c.split(";")[0])].filter(Boolean).join("; ");
    return { status: r.status, local: r.headers.get("location"), texto: await r.text() };
  };
  return { db, req, base, fechar: () => srv.close() };
}

test("utilidades: CPF, valores, link do Drive e leitura da pasta pública", () => {
  assert.equal(cpfValido("529.982.247-25"), true);
  assert.equal(cpfValido("111.111.111-11"), false);
  assert.equal(paraCentavos("1.080,50"), 108050);
  assert.equal(paraCentavos("460"), 46000);
  assert.equal(idDaPasta("https://drive.google.com/drive/folders/16ESgVI_FSKK3x-Od0_TmkO?usp=sharing"), "16ESgVI_FSKK3x-Od0_TmkO");
  const html = `<div id="entry-AAAAAAAAAAAAAAAAAAAAAAAA"><div class="flip-entry-title">IMG_10.JPG</div></div>
    <div id="entry-BBBBBBBBBBBBBBBBBBBBBBBB"><div class="flip-entry-title">IMG_2.jpg</div></div>
    <div id="entry-CCCCCCCCCCCCCCCCCCCCCCCC"><div class="flip-entry-title">video.MOV</div></div>`;
  assert.deepEqual(lerVisualizacaoPublica(html).map((f) => f.nome), ["IMG_2.jpg", "IMG_10.JPG"]);
  assert.match(codigoGaleria("Ana & Pedro"), /^ANAPEDRO-[2-9A-Z]{3}$/);
});

test("painel exige senha", async () => {
  const s = await servidor();
  try {
    assert.equal((await s.req("/painel")).local, "/entrar");
    assert.equal((await s.req("/entrar", { metodo: "POST", form: { senha: "errada" } })).status, 401);
    const ok = await s.req("/entrar", { metodo: "POST", form: { senha: "senha-teste" } });
    assert.equal(ok.local, "/painel");
    assert.equal((await s.req("/painel")).status, 200);
  } finally { s.fechar(); }
});

test("fluxo: cliente → orçamento aceito → contrato assinado", async () => {
  const s = await servidor();
  try {
    await s.req("/entrar", { metodo: "POST", form: { senha: "senha-teste" } });
    await s.req("/painel/pacotes", { metodo: "POST", form: { nome: "Casamento Completo", preco: "1.000,00", descricao: "Cerimônia e festa", itens: "300 fotos\nGaleria online" } });
    const novo = await s.req("/painel/clientes/novo", { metodo: "POST", form: { nome: "Ana Souza", telefone: "31999990000", tipo_servico: "Casamento", data_evento: "2027-05-10", status: "lead" } });
    const idCliente = novo.local.split("/").pop();
    const pacote = s.db.prepare("SELECT id FROM pacotes").get();
    await s.req(`/painel/clientes/${idCliente}/orcamento`, { metodo: "POST", form: { [`qtd_${pacote.id}`]: "1", desconto: "100" } });
    const orc = s.db.prepare("SELECT * FROM orcamentos").get();
    const pagOrc = await s.req(`/o/${orc.token}`, { semCookie: true });
    assert.match(pagOrc.texto, /R\$\s?900,00/);
    await s.req(`/o/${orc.token}/aceitar`, { metodo: "POST", semCookie: true });
    assert.equal(s.db.prepare("SELECT status FROM orcamentos").get().status, "aceito");

    const form = await s.req(`/painel/clientes/${idCliente}/contrato`);
    assert.match(form.texto, /value="900,00"/);
    await s.req(`/painel/clientes/${idCliente}/contrato`, { metodo: "POST", form: { "noiva.nome": "Ana Souza", "noivo.nome": "Pedro Lima", "evento.data": "2027-05-10", "valor.total": "900,00", "valor.sinal_percentual": "30", "valor.sinal_data": "2026-12-15" } });
    const k = s.db.prepare("SELECT * FROM contratos").get();
    assert.match(k.texto, /Ana Souza e Pedro Lima/);
    assert.match(k.texto, /Valor total do contrato: R\$\s?900,00/);
    assert.match(k.texto, /30% na data 15\/12\/2026, no valor total de R\$\s?270,00/);
    assert.match(k.texto, /70% equivalente a R\$\s?630,00, será pago em até 15 dias antes da data do evento \(25\/04\/2027\)/);
    assert.doesNotMatch(k.texto, /CPF do noivo/); // linha vazia some
    const semPortfolio = await s.req(`/c/${k.token}/assinar`, { metodo: "POST", semCookie: true, form: { nome: "Ana Souza", cpf: "529.982.247-25", concordo: "on" } });
    assert.match(decodeURIComponent(semPortfolio.local), /portfólio/);
    assert.equal(k.hash_sha256, hashTexto(k.texto));
    const ruim = await s.req(`/c/${k.token}/assinar`, { metodo: "POST", semCookie: true, form: { nome: "Ana Souza", cpf: "123", concordo: "on", portfolio: "sim" } });
    assert.match(decodeURIComponent(ruim.local), /CPF inválido/);
    await s.req(`/c/${k.token}/assinar`, { metodo: "POST", semCookie: true, form: { nome: "Ana Souza", cpf: "529.982.247-25", concordo: "on", portfolio: "nao" } });
    const k2 = s.db.prepare("SELECT * FROM contratos").get();
    assert.equal(k2.status, "assinado");
    assert.equal(k2.autoriza_portfolio, 0);
    await s.req(`/painel/contratos/${k2.id}/assinar`, { metodo: "POST" });
    assert.ok(s.db.prepare("SELECT contratada_assinado_em FROM contratos").get().contratada_assinado_em);
    const pdf = await fetch(`${s.base}/c/${k.token}/pdf`);
    assert.equal(pdf.headers.get("content-type"), "application/pdf");
    assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");
    const naoPdf = await fetch(`${s.base}/c/${k.token}/govbr`, { method: "POST", headers: { "content-type": "application/pdf" }, body: "texto qualquer" });
    assert.equal(naoPdf.status, 400);
    assert.equal(k2.assinatura_cpf, "529.982.247-25");
    assert.equal(s.db.prepare("SELECT status FROM clientes").get().status, "fechado");
  } finally { s.fechar(); }
});

test("galeria com senha: área do cliente, favoritas com limite e envio da seleção", async () => {
  const s = await servidor();
  try {
    await s.req("/entrar", { metodo: "POST", form: { senha: "senha-teste" } });
    const r = await s.req("/painel/galerias/nova", { metodo: "POST", form: { titulo: "Ana & Pedro", pasta_drive: "https://drive.google.com/drive/folders/16ESgVI_FSKK3x-Od0_TmkO", pin: "4821", limite_selecao: "2", permitir_download: "on" } });
    assert.equal(r.status, 303);
    const g = s.db.prepare("SELECT * FROM galerias").get();
    // visitante sem senha não favorita
    assert.equal((await s.req(`/g/${g.token}/favorita`, { metodo: "POST", semCookie: true, json: { id: "AAAAAAAAAAAAAAAAAAAA", on: true } })).status, 403);
    assert.equal((await s.req("/cliente", { metodo: "POST", form: { codigo: g.codigo, pin: "0000" } })).status, 401);
    const entrou = await s.req("/cliente", { metodo: "POST", form: { codigo: g.codigo.toLowerCase(), pin: "4821" } });
    assert.equal(entrou.local, `/g/${g.token}`);
    for (const id of ["AAAAAAAAAAAAAAAAAAAA", "BBBBBBBBBBBBBBBBBBBB"]) {
      assert.equal((await s.req(`/g/${g.token}/favorita`, { metodo: "POST", json: { id, nome: `${id}.jpg`, on: true } })).status, 200);
    }
    assert.equal((await s.req(`/g/${g.token}/favorita`, { metodo: "POST", json: { id: "CCCCCCCCCCCCCCCCCCCC", on: true } })).status, 409);
    assert.equal((await s.req(`/g/${g.token}/enviar`, { metodo: "POST" })).status, 200);
    assert.ok(s.db.prepare("SELECT selecao_enviada_em FROM galerias").get().selecao_enviada_em);
    assert.equal((await s.req(`/g/${g.token}/favorita`, { metodo: "POST", json: { id: "AAAAAAAAAAAAAAAAAAAA", on: false } })).status, 409);
  } finally { s.fechar(); }
});

test("modelo de contrato: dados do estúdio, campos vazios e nada de {{ }} sobrando", () => {
  const db = abrirBanco(":memory:");
  const texto = preencherContrato(db, { "noiva.nome": "João Silva", "valor.total": "1.000" });
  assert.match(texto, /João Silva/);
  assert.match(texto, /CNPJ nº 61\.307\.832\/0001-40/);
  assert.match(texto, /Data do evento: \[a preencher\]/);
  assert.doesNotMatch(texto, /\{\{/);
});

test("galeria mostra 'Baixar todas' só quando o download está liberado", async () => {
  const s = await servidor();
  const original = globalThis.fetch;
  try {
    await s.req("/entrar", { metodo: "POST", form: { senha: "senha-teste" } });
    await s.req("/painel/galerias/nova", { metodo: "POST", form: { titulo: "Com download", pasta_drive: "https://drive.google.com/drive/folders/PASTA1234567890", permitir_download: "on" } });
    await s.req("/painel/galerias/nova", { metodo: "POST", form: { titulo: "Sem download", pasta_drive: "https://drive.google.com/drive/folders/PASTA0987654321" } });
    const [com, sem] = s.db.prepare("SELECT token FROM galerias ORDER BY id").all();
    const pagCom = await s.req(`/g/${com.token}`, { semCookie: true });
    assert.match(pagCom.texto, /Baixar todas/);
    assert.match(pagCom.texto, /drive\.google\.com\/drive\/folders\/PASTA1234567890/);
    const pagSem = await s.req(`/g/${sem.token}`, { semCookie: true });
    assert.doesNotMatch(pagSem.texto, /Baixar todas/);
  } finally { globalThis.fetch = original; s.fechar(); }
});
