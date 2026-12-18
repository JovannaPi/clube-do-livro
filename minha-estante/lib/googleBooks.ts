/** Google Books (gratuito, sem chave, com CORS): segunda fonte de dados do livro. */
import { mapearGenero, type ResultadoBusca } from "./busca";

const BASE = "https://www.googleapis.com/books/v1/volumes";
const CAMPOS = "items(id,volumeInfo(title,subtitle,authors,publishedDate,description,pageCount,categories,imageLinks))";

type Volume = {
  id?: string;
  volumeInfo?: {
    title?: string; subtitle?: string; authors?: string[]; publishedDate?: string; description?: string;
    pageCount?: number; categories?: string[]; imageLinks?: Record<string, string>;
  };
};

/** Texto da sinopse sem as marcas HTML que o Google às vezes devolve. */
export function limparSinopse(t?: string): string | undefined {
  if (!t) return undefined;
  const s = t.replace(/<br\s*\/?>|<\/p>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return s.length >= 20 ? s : undefined;
}

/** A capa vem em http e com "curl" de borda; usa https e tira o efeito. */
export function capaDoGoogle(links?: Record<string, string>): string | undefined {
  const u = links?.thumbnail ?? links?.smallThumbnail ?? links?.medium ?? links?.large;
  return u ? u.replace(/^http:\/\//, "https://").replace(/&edge=curl/g, "") : undefined;
}

export function normalizarVolume(v: Volume): ResultadoBusca | null {
  const i = v.volumeInfo;
  if (!v.id || !i?.title) return null;
  const assuntos = (i.categories ?? []).slice(0, 10);
  const ano = parseInt((i.publishedDate ?? "").slice(0, 4), 10);
  return {
    id: `g:${v.id}`,
    titulo: i.subtitle && i.title.length < 12 ? `${i.title}: ${i.subtitle}` : i.title,
    autor: i.authors?.[0],
    ano: Number.isFinite(ano) ? ano : undefined,
    paginas: i.pageCount && i.pageCount > 0 ? i.pageCount : undefined,
    capaUrl: capaDoGoogle(i.imageLinks),
    genero: mapearGenero(assuntos),
    assuntos,
    sinopse: limparSinopse(i.description),
    fonte: "google",
  };
}

/** `consulta` livre ("dom casmurro") ou estruturada (título e autor). */
export async function buscarNoGoogle(consulta: string | { titulo: string; autor?: string }, sinal?: AbortSignal): Promise<ResultadoBusca[]> {
  const q = typeof consulta === "string" ? consulta.trim() : `intitle:${consulta.titulo.trim()}${consulta.autor ? `+inauthor:${consulta.autor.trim()}` : ""}`;
  if (q.length < 2) return [];
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  sinal?.addEventListener("abort", () => ctrl.abort());
  try {
    const r = await fetch(`${BASE}?q=${encodeURIComponent(q).replace(/%2B/g, "+")}&maxResults=8&printType=books&fields=${encodeURIComponent(CAMPOS)}`, { signal: ctrl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    return ((j.items ?? []) as Volume[]).map(normalizarVolume).filter((x): x is ResultadoBusca => !!x);
  } finally { clearTimeout(t); }
}
