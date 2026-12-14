import { createHash } from "node:crypto";
import { config } from "./db.js";
import { dataBR, reais, paraCentavos } from "./html.js";

/** Soma itens e desconto de um orçamento. */
export function totalOrcamento(orc) {
  const itens = JSON.parse(orc.itens_json || "[]");
  const bruto = itens.reduce((s, i) => s + i.preco_centavos * (i.quantidade || 1), 0);
  return { itens, bruto, total: Math.max(0, bruto - (orc.desconto_centavos || 0)) };
}

const menosDias = (iso, dias) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ""))) return "";
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0, 10);
};

/** Dados iniciais do formulário a partir do cliente e do último orçamento. */
export function dadosIniciais(cliente, orcamento) {
  const t = orcamento ? totalOrcamento(orcamento) : null;
  return {
    "noiva.nome": cliente.nome || "",
    "noiva.cpf": cliente.cpf || "",
    "noiva.telefone": cliente.telefone || "",
    "contratante.endereco": cliente.endereco || "",
    "contratante.email": cliente.email || "",
    "evento.data": cliente.data_evento || "",
    "evento.endereco": cliente.local_evento || "",
    "evento.servico": cliente.tipo_servico || "",
    "evento.pacote": t ? t.itens.map((i) => i.nome).join(" + ") : "",
    "valor.total": t ? (t.total / 100).toFixed(2).replace(".", ",") : "",
    "valor.sinal_percentual": "30",
    "valor.sinal_data": new Date().toISOString().slice(0, 10),
  };
}

/** Calcula os campos derivados (sinal, restante, datas formatadas, nomes). */
export function calcularCampos(dados) {
  const d = { ...dados };
  const total = paraCentavos(d["valor.total"]);
  const pct = Math.min(100, Math.max(0, Number(String(d["valor.sinal_percentual"] || "0").replace(",", ".")) || 0));
  const sinal = Math.round((total * pct) / 100);
  const fmtPct = (n) => `${String(Math.round(n * 100) / 100).replace(".", ",")}%`;
  const saida = {
    ...d,
    "valor.total": total ? reais(total) : "",
    "valor.sinal_percentual": total ? fmtPct(pct) : "",
    "valor.sinal": total ? reais(sinal) : "",
    "valor.restante_percentual": total ? fmtPct(100 - pct) : "",
    "valor.restante": total ? reais(total - sinal) : "",
    "valor.restante_data": dataBR(menosDias(d["evento.data"], 15)),
    "valor.sinal_data": dataBR(d["valor.sinal_data"]),
    "evento.data": dataBR(d["evento.data"]),
    "contratante.nomes": [d["noiva.nome"], d["noivo.nome"]].map((x) => String(x || "").trim()).filter(Boolean).join(" e "),
  };
  return saida;
}

/** Preenche o modelo; linhas de lista ("- Campo: {{x}}") com campo vazio são removidas. */
export function preencherContrato(db, dados) {
  const modelo = config(db, "contrato_modelo");
  const valores = {
    "estudio.nome": config(db, "estudio_nome", "Léo & Mari Fotografia"),
    "estudio.razao": config(db, "estudio_razao", "[razão social]"),
    "estudio.documento": config(db, "estudio_documento", "[CNPJ]"),
    "estudio.endereco": config(db, "estudio_endereco", "[endereço]"),
    "estudio.telefone": config(db, "estudio_telefone", "[telefone]"),
    "estudio.email": config(db, "estudio_email", "[e-mail]"),
    "estudio.pix": config(db, "estudio_pix", "[chave PIX]"),
    "estudio.cidade": config(db, "estudio_cidade", "Ipatinga/MG"),
    hoje: new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }),
    ...calcularCampos(dados),
  };
  const vazio = (k) => !String(valores[k] ?? "").trim();
  return modelo
    .split("\n")
    .filter((linha) => {
      const campos = [...linha.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((m) => m[1]);
      return !(linha.trimStart().startsWith("- ") && campos.length && campos.every(vazio));
    })
    .join("\n")
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k) => (vazio(k) ? "[a preencher]" : String(valores[k])));
}

export const hashTexto = (texto) => createHash("sha256").update(texto, "utf8").digest("hex");

/** CPF: 11 dígitos com dígitos verificadores válidos. */
export function cpfValido(cpf) {
  const d = String(cpf || "").replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}
