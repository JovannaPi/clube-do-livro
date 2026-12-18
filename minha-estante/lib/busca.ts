/** Busca de livros no Open Library e no Google Books (gratuitos, sem chave, com CORS). */
import { buscarNoGoogle } from "./googleBooks";

export interface ResultadoBusca {
  id: string;          // chave da obra, ex.: "/works/OL82563W"
  titulo: string;
  autor?: string;
  ano?: number;
  paginas?: number;
  capaUrl?: string;
  genero?: string;
  assuntos: string[];
  /** Sinopse, quando a fonte já a entrega (Google Books). */
  sinopse?: string;
  fonte?: "openlibrary" | "google";
}

const BASE = "https://openlibrary.org";

/** Assuntos do Open Library → gêneros usados na estante. */
const GENEROS: [RegExp, string][] = [
  [/manga|manhwa|webtoon|comics|graphic novel/, "Mangá/Manhwa"],
  [/science fiction|sci-fi|ficção científica/, "Ficção Científica"],
  [/fantasy|fantasia|magic|wizard/, "Fantasia"],
  [/horror|terror|ghost|vampire/, "Terror"],
  [/mystery|detective|crime|thriller|suspense|mistério/, "Mistério"],
  [/romance|love stories|amor/, "Romance"],
  [/adventure|aventura/, "Aventura"],
  [/self-help|biograph|history|psycholog|business|nonfiction|non-fiction|autoajuda/, "Não-ficção"],
];

export function mapearGenero(assuntos: string[]): string | undefined {
  const texto = assuntos.join(" | ").toLowerCase();
  return GENEROS.find(([re]) => re.test(texto))?.[1];
}

type Doc = {
  key?: string; title?: string; author_name?: string[]; first_publish_year?: number;
  number_of_pages_median?: number; cover_i?: number; subject?: string[];
};

export function normalizarDoc(d: Doc): ResultadoBusca | null {
  if (!d.title || !d.key) return null;
  const assuntos = (d.subject ?? []).slice(0, 40);
  return {
    id: d.key,
    titulo: d.title,
    autor: d.author_name?.[0],
    ano: d.first_publish_year,
    paginas: d.number_of_pages_median,
    capaUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : undefined,
    genero: mapearGenero(assuntos),
    assuntos,
    fonte: "openlibrary",
  };
}

async function pegarJson(url: string, sinal?: AbortSignal) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  sinal?.addEventListener("abort", () => ctrl.abort());
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

async function buscarNoOpenLibrary(q: string, sinal?: AbortSignal): Promise<ResultadoBusca[]> {
  const campos = "key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject";
  const j = await pegarJson(`${BASE}/search.json?q=${encodeURIComponent(q)}&limit=8&fields=${campos}`, sinal);
  return ((j.docs ?? []) as Doc[]).map(normalizarDoc).filter((x): x is ResultadoBusca => !!x);
}

const chave = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const mesmoTitulo = (a: string, b: string) => { const x = chave(a), y = chave(b); return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 5 && (x.startsWith(y) || y.startsWith(x)))); };
const mesmoAutor = (a?: string, b?: string) => { if (!a || !b) return true; const x = chave(a).split(" ").pop(), y = chave(b).split(" ").pop(); return !!x && x === y; };

/** O que falta no resultado do Open Library é completado com o do Google Books (e vice-versa). */
export function mesclar(ol: ResultadoBusca[], g: ResultadoBusca[]): ResultadoBusca[] {
  const usados = new Set<string>();
  const juntos = ol.map(o => {
    const par = g.find(x => !usados.has(x.id) && mesmoTitulo(o.titulo, x.titulo) && mesmoAutor(o.autor, x.autor));
    if (!par) return o;
    usados.add(par.id);
    return { ...o, autor: o.autor ?? par.autor, ano: o.ano ?? par.ano, paginas: o.paginas ?? par.paginas, capaUrl: o.capaUrl ?? par.capaUrl, genero: o.genero ?? par.genero, sinopse: o.sinopse ?? par.sinopse };
  });
  return [...juntos, ...g.filter(x => !usados.has(x.id))].slice(0, 10);
}

/**
 * Procura nas duas fontes ao mesmo tempo. Se uma falhar (sem rede, limite de uso), usa só a outra;
 * só dá erro quando as duas falham.
 */
export async function buscarLivros(consulta: string | { titulo: string; autor?: string }, sinal?: AbortSignal): Promise<ResultadoBusca[]> {
  const q = typeof consulta === "string" ? consulta.trim() : `${consulta.titulo} ${consulta.autor ?? ""}`.trim();
  if (q.length < 2) return [];
  const [a, b] = await Promise.allSettled([buscarNoOpenLibrary(q, sinal), buscarNoGoogle(consulta, sinal)]);
  if (a.status === "rejected" && b.status === "rejected") throw a.reason;
  return mesclar(a.status === "fulfilled" ? a.value : [], b.status === "fulfilled" ? b.value : []);
}

/** Sinopse da obra (campo opcional; pode vir como texto ou {value}). */
export async function buscarSinopse(chave: string): Promise<string | undefined> {
  try {
    const j = await pegarJson(`${BASE}${chave}.json`);
    const d = typeof j.description === "string" ? j.description : j.description?.value;
    return d ? String(d).split(/\r?\n---|\r?\n\r?\n\(\[source\]/)[0].trim() : undefined;
  } catch { return undefined; }
}
