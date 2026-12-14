import PDFDocument from "pdfkit";

/** Gera o PDF do contrato (texto + registro de assinaturas + código de verificação). Retorna o stream. */
export function gerarPdfContrato(k, { estudio, url }) {
  const doc = new PDFDocument({ size: "A4", margins: { top: 60, bottom: 60, left: 60, right: 60 }, info: { Title: "Contrato de prestação de serviços fotográficos", Author: estudio } });
  const musgo = "#2b3826", suave = "#6b6258";
  doc.font("Helvetica-Bold").fontSize(15).fillColor(musgo).text(estudio, { align: "center" });
  doc.moveDown(0.8);
  const linhas = String(k.texto).split("\n");
  for (const linha of linhas) {
    const titulo = /^(\d+\. [A-ZÁÉÍÓÚÂÊÔÃÕÇ ,]+|CONTRATO DE PRESTAÇÃO.*|CONTRATANTE:|CONTRATADA:.*)$/.test(linha.trim()) && linha.trim() === linha.trim().toUpperCase();
    if (!linha.trim()) { doc.moveDown(0.4); continue; }
    doc.font(titulo ? "Helvetica-Bold" : "Helvetica").fontSize(titulo ? 11 : 9.5).fillColor(titulo ? musgo : "#222").text(linha, { align: titulo ? "left" : "justify" });
  }
  doc.moveDown(1.2);
  doc.font("Helvetica-Bold").fontSize(11).fillColor(musgo).text("REGISTRO DE ASSINATURAS ELETRÔNICAS");
  doc.font("Helvetica").fontSize(9).fillColor("#222");
  if (k.status === "assinado") {
    doc.text(`CONTRATANTE: ${k.assinatura_nome} · CPF ${k.assinatura_cpf} · ${k.assinado_em} (UTC) · IP ${k.assinatura_ip}`);
    doc.text(`Uso de imagens no portfólio (cláusula 13.3): ${k.autoriza_portfolio ? "AUTORIZO" : "NÃO AUTORIZO"}`);
  } else doc.text("CONTRATANTE: aguardando assinatura.");
  doc.text(k.contratada_assinado_em ? `CONTRATADA: ${k.contratada_nome} · ${k.contratada_assinado_em} (UTC)` : "CONTRATADA: aguardando assinatura.");
  doc.moveDown(0.6).fillColor(suave).fontSize(8)
    .text(`Código de verificação (SHA-256 do texto): ${k.hash_sha256}`)
    .text(`Consulta do documento: ${url}`)
    .text("Assinatura eletrônica simples (Lei 14.063/2020 e MP 2.200-2/2001, art. 10, § 2º). Para assinatura avançada, este PDF pode ser assinado também em assinador.iti.br (gov.br).");
  doc.end();
  return doc;
}
