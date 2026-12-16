/** Cores por gênero (usadas em gráficos, selos e lombadas). */
export const GENERO_CORES: Record<string, string> = {
  "Romance": "#d6456b",
  "Fantasia": "#8e5bd6",
  "Otome Isekai": "#d6459f",
  "Ficção Científica": "#1f9bb5",
  "Mistério": "#c98a1b",
  "Terror": "#c43d3d",
  "Não-ficção": "#2f9e72",
  "Aventura": "#d9702a",
  "Mangá/Manhwa": "#1f9e92",
};

const PALETA_NEUTRA = ["#6b4a8f", "#8a4f5d", "#476a73", "#7a6a3a", "#4f5f8f", "#855a3e", "#58704f", "#74507a"];

export function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Cor do gênero; sem gênero, uma cor estável derivada do título. */
export function corDoLivro(titulo: string, genero?: string) {
  return (genero && GENERO_CORES[genero]) || PALETA_NEUTRA[hash(titulo) % PALETA_NEUTRA.length];
}
