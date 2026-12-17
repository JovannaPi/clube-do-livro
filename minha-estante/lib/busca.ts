/** Busca de livros no Open Library (gratuito, sem chave, com CORS). */
export interface ResultadoBusca {
  id: string;          // chave da obra, ex.: "/works/OL82563W"
  titulo: string;
  autor?: string;
  ano?: number;
  paginas?: number;
  capaUrl?: string;
  genero?: string;
  assuntos: string[];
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

export async function buscarLivros(consulta: string, sinal?: AbortSignal): Promise<ResultadoBusca[]> {
  const q = consulta.trim();
  if (q.length < 2) return [];
  const campos = "key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject";
  const j = await pegarJson(`${BASE}/search.json?q=${encodeURIComponent(q)}&limit=8&fields=${campos}`, sinal);
  return ((j.docs ?? []) as Doc[]).map(normalizarDoc).filter((x): x is ResultadoBusca => !!x);
}

/** Sinopse da obra (campo opcional; pode vir como texto ou {value}). */
export async function buscarSinopse(chave: string): Promise<string | undefined> {
  try {
    const j = await pegarJson(`${BASE}${chave}.json`);
    const d = typeof j.description === "string" ? j.description : j.description?.value;
    return d ? String(d).split(/\r?\n---|\r?\n\r?\n\(\[source\]/)[0].trim() : undefined;
  } catch { return undefined; }
}
