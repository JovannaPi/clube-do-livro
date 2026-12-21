import type { Livro } from "./types";

/** Livro como o calendário (clube do livro) guarda em `livros/{id}`. */
export interface LivroDoClube {
  id: string;
  titulo?: string;
  autor?: string;
  capaUrl?: string;
  genero?: string;
  sinopse?: string;
  totalCapitulos?: number | null;
  status?: "planejado" | "lendo" | "trocar" | "concluido" | "abandonado";
  leitorAtualUid?: string | null;
  leituras?: Record<string, { dataInicio?: string; dataFim?: string; nota?: number | null; name?: string }>;
}

export const PREFIXO_CLUBE = "clube:";
export const veioDoClube = (id: string) => id.startsWith(PREFIXO_CLUBE);

export const chaveTitulo = (t?: string) => (t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Traduz um livro do clube para a estante, do ponto de vista de quem entrou (`uid`).
 * Só entram livros que essa pessoa está lendo, terminou ou abandonou; o que está só
 * planejado, ou é leitura da outra pessoa, fica de fora.
 */
export function livroDoClubeParaEstante(d: LivroDoClube, uid: string, capitulosFeitos = 0): Livro | null {
  if (!d.titulo) return null;
  const eu = d.leituras?.[uid];
  const terminei = !!(eu?.dataFim || eu?.nota != null);
  let status: Livro["status"] | null = null;
  if (terminei) status = "lido";
  else if (d.status === "lendo" && d.leitorAtualUid === uid) status = "lendo";
  else if (d.status === "abandonado" && eu?.dataInicio) status = "abandonado";
  if (!status) return null;

  const total = d.totalCapitulos || undefined;
  return {
    id: PREFIXO_CLUBE + d.id,
    titulo: d.titulo,
    autor: d.autor || undefined,
    capaUrl: d.capaUrl || undefined,
    genero: d.genero || undefined,
    sinopse: d.sinopse || undefined,
    status,
    nota: eu?.nota ?? undefined,
    dataInicio: eu?.dataInicio,
    dataFim: status === "lido" ? eu?.dataFim : undefined,
    tipoProgresso: "capitulos",
    paginas: total,
    paginasLidas: status === "lido" ? total : total ? Math.min(total, capitulosFeitos) : capitulosFeitos || undefined,
    doClube: true,
  };
}

/** Tira da lista do clube o que já está na estante com o mesmo título (para não contar duas vezes). */
export function semRepetidos(doClube: Livro[], daEstante: Livro[]) {
  const nomes = new Set(daEstante.map(l => chaveTitulo(l.titulo)));
  const unicos = doClube.filter(l => !nomes.has(chaveTitulo(l.titulo)));
  return { unicos, repetidos: doClube.length - unicos.length };
}
