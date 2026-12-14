// Utilidades de HTML: escape, layout do painel e páginas públicas com a identidade Léo & Mari.
export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const reais = (centavos) => (Number(centavos || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Converte "1.234,56" ou "1234.56" em centavos. */
export function paraCentavos(texto) {
  const s = String(texto ?? "").trim().replace(/[^\d,.-]/g, "");
  if (!s) return 0;
  const normal = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(normal);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export const dataBR = (iso) => {
  if (!iso) return "";
  const [a, m, d] = String(iso).slice(0, 10).split("-");
  return d && m && a ? `${d}/${m}/${a}` : esc(iso);
};

const FONTES = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Montserrat:wght@400;500;600&display=swap" rel="stylesheet">`;

export function pagina({ titulo, corpo, painel = true, ativo = "" }) {
  const menu = painel
    ? `<header class="topo"><a class="marca" href="/painel">Léo <em>&amp;</em> Mari <span>Studio</span></a>
      <nav>${[
        ["/painel", "Início"],
        ["/painel/clientes", "Clientes"],
        ["/painel/pacotes", "Pacotes"],
        ["/painel/galerias", "Galerias"],
        ["/painel/config", "Configurações"],
      ]
        .map(([h, t]) => `<a href="${h}" class="${ativo === h ? "ativo" : ""}">${t}</a>`)
        .join("")}<form method="post" action="/sair"><button class="link">Sair</button></form></nav></header>`
    : "";
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>${FONTES}<link rel="stylesheet" href="/estilo.css"></head>
<body class="${painel ? "painel" : "publico"}">${menu}<main>${corpo}</main></body></html>`;
}
