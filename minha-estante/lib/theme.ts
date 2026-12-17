/** Cores por gênero (capas, selos e lombadas) — tons de tecido/papel. */
export const GENERO_CORES: Record<string, string> = {
  "Romance": "#d9577a",
  "Fantasia": "#7a5cc4",
  "Otome Isekai": "#d46aa8",
  "Ficção Científica": "#2f9bb0",
  "Mistério": "#c08a1f",
  "Terror": "#a8403f",
  "Não-ficção": "#3d9a74",
  "Aventura": "#df7a3a",
  "Mangá/Manhwa": "#2f9e92",
};

export type Padrao = "estrelas" | "flores" | "coracoes" | "listras" | "luas" | "xadrez" | "ondas" | "bolinhas";
const PADROES: Padrao[] = ["estrelas", "flores", "coracoes", "listras", "luas", "xadrez", "ondas", "bolinhas"];
const PADRAO_GENERO: Record<string, Padrao> = {
  "Fantasia": "estrelas", "Otome Isekai": "flores", "Romance": "coracoes", "Mistério": "listras", "Terror": "luas",
  "Ficção Científica": "xadrez", "Aventura": "ondas", "Não-ficção": "bolinhas", "Mangá/Manhwa": "flores",
};
const PALETA_NEUTRA = ["#7d62b8", "#c4566f", "#4a8a9c", "#b58a2c", "#5a74b8", "#b0693c", "#5f8a58", "#9a5aa0"];

export function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Cor do gênero; sem gênero, uma cor estável derivada do título. */
export function corDoLivro(titulo: string, genero?: string) {
  return (genero && GENERO_CORES[genero]) || PALETA_NEUTRA[hash(titulo) % PALETA_NEUTRA.length];
}

export function padraoDoLivro(titulo: string, genero?: string): Padrao {
  return (genero && PADRAO_GENERO[genero]) || PADROES[hash(titulo + "p") % PADROES.length];
}

/** Ladrilho SVG (24×24) do padrão, em branco translúcido, como data-URI. */
export function trama(p: Padrao): string {
  const f = "fill='white' fill-opacity='0.30'";
  const s = "stroke='white' stroke-opacity='0.32' fill='none' stroke-width='1.6' stroke-linecap='round'";
  const t: Record<Padrao, string> = {
    estrelas: `<path ${f} d='M12 3l1.6 4.6L18 9l-4.4 1.4L12 15l-1.6-4.6L6 9l4.4-1.4z'/><circle cx='3' cy='19' r='1' ${f}/><circle cx='21' cy='18' r='1.2' ${f}/>`,
    flores: `<g ${f}><circle cx='12' cy='6.5' r='3'/><circle cx='17.5' cy='12' r='3'/><circle cx='12' cy='17.5' r='3'/><circle cx='6.5' cy='12' r='3'/></g><circle cx='12' cy='12' r='2.2' fill='white' fill-opacity='0.6'/>`,
    coracoes: `<path ${f} d='M12 19s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 1.8C19 14.6 12 19 12 19z'/>`,
    listras: `<path ${s} d='M-2 26L26 -2M-2 14L14 -2M10 26L26 10'/>`,
    luas: `<path ${f} d='M14 4a7 7 0 1 0 6 10 6 6 0 0 1-6-10z'/><circle cx='4' cy='20' r='1' ${f}/>`,
    xadrez: `<rect x='0' y='0' width='12' height='12' ${f}/><rect x='12' y='12' width='12' height='12' ${f}/>`,
    ondas: `<path ${s} d='M0 8q6-6 12 0t12 0M0 20q6-6 12 0t12 0'/>`,
    bolinhas: `<circle cx='6' cy='6' r='2.4' ${f}/><circle cx='18' cy='18' r='2.4' ${f}/>`,
  };
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>${t[p]}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
