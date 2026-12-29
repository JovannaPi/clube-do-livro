import type { Frase, Livro, Meta } from "./types";
import { anoConclusao, comRecuperacao, minutosTotais, sequencias } from "./utils";

/* ───────── nível (XP) ───────── */

/** 1 XP por minuto cronometrado, 1 por página/capítulo registrado, 100 por livro concluído, 5 por frase guardada. */
export function xpTotal(livros: Livro[], frases: Frase[]) {
  const paginas = livros.reduce((s, l) => s + (l.registros ?? []).reduce((a, r) => a + r.paginas, 0), 0);
  const lidos = livros.filter(l => l.status === "lido").length;
  return minutosTotais(livros) + paginas + lidos * 100 + frases.length * 5;
}

const NOMES = ["Folheando", "Marcador de páginas", "Traça de livros", "Livro de cabeceira", "Biblioteca ambulante", "Estante cheia", "Cantinho encantado", "Cidade das letras", "Lenda da estante"];
/** O nível n começa em 50·n·(n−1) XP: 0, 100, 300, 600, 1000, 1500… */
const inicioDoNivel = (n: number) => 50 * n * (n - 1);

export function nivelDe(xp: number) {
  let nivel = 1;
  while (inicioDoNivel(nivel + 1) <= xp) nivel++;
  const ini = inicioDoNivel(nivel), prox = inicioDoNivel(nivel + 1);
  return { nivel, nome: NOMES[Math.min(nivel, NOMES.length) - 1], xp, noNivel: xp - ini, tamanho: prox - ini, pct: Math.round(((xp - ini) / (prox - ini)) * 100) };
}

/* ───────── conquistas ───────── */

export type Conquista = { id: string; nome: string; desc: string; icone: "livro" | "chama" | "relogio" | "trofeu" | "gelo" | "frase" | "estrela" | "medalha"; feita: boolean; progresso?: string };

export function estadoDoJogo(livros: Livro[], frases: Frase[], meta: Meta) {
  const rec = comRecuperacao(livros, meta.metaMinutos);
  const seq = sequencias(rec.dias);
  const xp = xpTotal(livros, frases);
  const nivel = nivelDe(xp);
  const lidos = livros.filter(l => l.status === "lido");
  const porMes = new Map<string, number>();
  lidos.forEach(l => { const m = (l.dataFim || l.criadoEm || "").slice(0, 7); if (m) porMes.set(m, (porMes.get(m) ?? 0) + 1); });
  const melhorMes = Math.max(0, ...porMes.values());
  const horas = Math.floor(minutosTotais(livros) / 60);
  const ano = new Date().getFullYear();
  const lidosAno = lidos.filter(l => !l.foraDoDesafio && anoConclusao(l) === ano).length;
  const cont = (id: string, nome: string, desc: string, icone: Conquista["icone"], atual: number, alvo: number): Conquista =>
    ({ id, nome, desc, icone, feita: atual >= alvo, progresso: atual >= alvo ? undefined : `${Math.min(atual, alvo)}/${alvo}` });

  const conquistas: Conquista[] = [
    cont("livro-1", "Primeiro livro", "Conclua um livro.", "livro", lidos.length, 1),
    cont("livro-5", "Cinco na estante", "Conclua 5 livros.", "livro", lidos.length, 5),
    cont("livro-10", "Dez livros", "Conclua 10 livros.", "livro", lidos.length, 10),
    cont("livro-25", "Vinte e cinco livros", "Conclua 25 livros.", "trofeu", lidos.length, 25),
    cont("seq-3", "Pegando o ritmo", "3 dias seguidos lendo.", "chama", seq.melhor, 3),
    cont("seq-7", "Uma semana inteira", "7 dias seguidos lendo.", "chama", seq.melhor, 7),
    cont("seq-30", "Mês de leitura", "30 dias seguidos lendo.", "chama", seq.melhor, 30),
    cont("horas-10", "10 horas de leitura", "Some 10 horas no cronômetro.", "relogio", horas, 10),
    cont("horas-50", "50 horas de leitura", "Some 50 horas no cronômetro.", "relogio", horas, 50),
    cont("livrao", "Livrão", "Conclua um livro de 500 páginas ou mais.", "livro", lidos.some(l => l.tipoProgresso !== "capitulos" && (l.paginas ?? 0) >= 500) ? 1 : 0, 1),
    cont("maratona", "Maratona do mês", "Conclua 5 livros no mesmo mês.", "trofeu", melhorMes, 5),
    cont("volta", "Volta por cima", "Recupere uma sequência.", "estrela", rec.recuperados.size ? 1 : 0, 1),
    cont("folga", "Dia de folga", "Use uma folga para salvar a sequência.", "gelo", rec.congelados.size ? 1 : 0, 1),
    cont("frases-10", "Caderno cheio", "Guarde 10 frases.", "frase", frases.length, 10),
    cont("meta-ano", "Meta do ano", `Cumpra a meta de ${ano}.`, "medalha", meta.meta ? lidosAno : 0, meta.meta || 1),
    cont("nivel-5", "Biblioteca ambulante", "Chegue ao nível 5.", "estrela", nivel.nivel, 5),
  ];
  return { rec, seq, xp, nivel, conquistas };
}
