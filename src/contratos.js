import { createHash } from "node:crypto";
import { config } from "./db.js";
import { dataBR, reais } from "./html.js";

/** Soma itens e desconto de um orçamento. */
export function totalOrcamento(orc) {
  const itens = JSON.parse(orc.itens_json || "[]");
  const bruto = itens.reduce((s, i) => s + i.preco_centavos * (i.quantidade || 1), 0);
  return { itens, bruto, total: Math.max(0, bruto - (orc.desconto_centavos || 0)) };
}

/** Preenche o modelo de contrato com os dados do estúdio, do cliente e do último orçamento aceito/enviado. */
export function preencherContrato(db, cliente, orcamento) {
  const modelo = config(db, "contrato_modelo");
  const t = orcamento ? totalOrcamento(orcamento) : { itens: [], total: 0 };
  const valores = {
    "estudio.nome": config(db, "estudio_nome", "Léo & Mari Fotografia"),
    "estudio.documento": config(db, "estudio_documento", "[CNPJ/CPF do estúdio]"),
    "estudio.endereco": config(db, "estudio_endereco", "[endereço do estúdio]"),
    "estudio.cidade": config(db, "estudio_cidade", "Ipatinga/MG"),
    "cliente.nome": cliente.nome,
    "cliente.cpf": cliente.cpf || "[CPF]",
    "cliente.endereco": cliente.endereco || "[endereço]",
    "cliente.telefone": cliente.telefone || "[telefone]",
    "cliente.email": cliente.email || "[e-mail]",
    "cliente.tipo_servico": cliente.tipo_servico || "[tipo de serviço]",
    "cliente.data_evento": cliente.data_evento ? dataBR(cliente.data_evento) : "[data do evento]",
    "cliente.local_evento": cliente.local_evento || "[local do evento]",
    "orcamento.itens": t.itens.length ? t.itens.map((i) => `- ${i.nome}${i.quantidade > 1 ? ` (x${i.quantidade})` : ""}: ${reais(i.preco_centavos * (i.quantidade || 1))}`).join("\n") : "[itens do orçamento]",
    "orcamento.total": orcamento ? reais(t.total) : "[valor total]",
    hoje: new Date().toLocaleDateString("pt-BR"),
  };
  return modelo.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k) => (k in valores ? valores[k] : m));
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
