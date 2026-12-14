// Lê as fotos de uma pasta do Google Drive compartilhada como "qualquer pessoa com o link".
// Com GOOGLE_API_KEY usa a API oficial (lista completa); sem chave, lê a visualização pública da pasta.
const cache = new Map(); // pastaId -> { em, arquivos }
const TEMPO_CACHE_MS = 10 * 60 * 1000;
const IMAGEM = /\.(jpe?g|png|webp|heic|tiff?)$/i;

/** Extrai o ID de um link de pasta do Drive (ou aceita o ID puro). */
export function idDaPasta(link) {
  const s = String(link || "").trim();
  const m = s.match(/folders\/([A-Za-z0-9_-]{10,})/) || s.match(/[?&]id=([A-Za-z0-9_-]{10,})/) || s.match(/^([A-Za-z0-9_-]{10,})$/);
  return m ? m[1] : null;
}

export const urlImagem = (id, largura = 1600) => `https://lh3.googleusercontent.com/d/${id}=w${largura}`;
export const urlDownload = (id) => `https://drive.google.com/uc?export=download&id=${id}`;

async function listarPelaApi(pastaId, chave, fetchFn) {
  const arquivos = [];
  let pageToken = "";
  do {
    const q = encodeURIComponent(`'${pastaId}' in parents and trashed = false and mimeType contains 'image/'`);
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name)&orderBy=name&pageSize=1000&key=${chave}${pageToken ? `&pageToken=${pageToken}` : ""}`;
    const r = await fetchFn(url);
    if (!r.ok) throw new Error(`Drive API respondeu ${r.status}`);
    const j = await r.json();
    arquivos.push(...j.files.map((f) => ({ id: f.id, nome: f.name })));
    pageToken = j.nextPageToken || "";
  } while (pageToken);
  return arquivos;
}

export function lerVisualizacaoPublica(html) {
  const arquivos = [];
  const re = /id="entry-([A-Za-z0-9_-]{20,})"[\s\S]*?flip-entry-title">([^<]+)</g;
  let m;
  while ((m = re.exec(html))) {
    const nome = m[2].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    if (IMAGEM.test(nome)) arquivos.push({ id: m[1], nome });
  }
  return arquivos.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { numeric: true }));
}

async function listarSemChave(pastaId, fetchFn) {
  const r = await fetchFn(`https://drive.google.com/embeddedfolderview?id=${pastaId}`, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!r.ok) throw new Error(`Não consegui abrir a pasta (${r.status}). Ela está compartilhada como "qualquer pessoa com o link"?`);
  return lerVisualizacaoPublica(await r.text());
}

/** Lista as imagens da pasta (com cache de 10 min). */
export async function listarFotos(linkOuId, { fetchFn = fetch, chave = process.env.GOOGLE_API_KEY, forcar = false } = {}) {
  const pastaId = idDaPasta(linkOuId);
  if (!pastaId) throw new Error("Link da pasta do Drive inválido.");
  const c = cache.get(pastaId);
  if (c && !forcar && Date.now() - c.em < TEMPO_CACHE_MS) return c.arquivos;
  const arquivos = chave ? await listarPelaApi(pastaId, chave, fetchFn) : await listarSemChave(pastaId, fetchFn);
  cache.set(pastaId, { em: Date.now(), arquivos });
  return arquivos;
}
