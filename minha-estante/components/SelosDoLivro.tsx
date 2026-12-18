"use client";

import { useMemo } from "react";
import { Hourglass, Library, Mountain, Star, Sunrise, Zap, type LucideIcon } from "lucide-react";
import type { Livro } from "@/lib/types";
import { anoConclusao, diasDeLeitura } from "@/lib/utils";
import { Carimbo, type Forma } from "./Carimbo";

export type SeloLivro = { id: string; nome: string; curto: string; dica: string; cor: string; Icone: LucideIcon; forma: Forma };

const DEF: Record<string, Omit<SeloLivro, "id">> = {
  primeiro: { nome: "Primeiro do ano", curto: "1º DO ANO", dica: "O primeiro livro que você terminou no ano.", cor: "#d9822b", Icone: Sunrise, forma: "anel" },
  rapido: { nome: "Lido rápido", curto: "LIDO RÁPIDO", dica: "Terminado em até 3 dias.", cor: "#2f8f67", Icone: Zap, forma: "pontilhado" },
  demorado: { nome: "Leitura demorada", curto: "DEMORADO", dica: "Levou 45 dias ou mais, e tudo bem: cada livro tem o seu tempo.", cor: "#8e5bd6", Icone: Hourglass, forma: "postal" },
  tijolao: { nome: "Tijolão", curto: "TIJOLÃO", dica: "Um livro de 500 páginas ou mais, lido até o fim.", cor: "#b0802f", Icone: Mountain, forma: "postal" },
  nota10: { nome: "Nota dez", curto: "NOTA DEZ", dica: "Recebeu a nota máxima.", cor: "#d9577a", Icone: Star, forma: "festonado" },
  serie: { nome: "Série completa", curto: "COMPLETA", dica: "Fechou todos os volumes desta série.", cor: "#3a8fa3", Icone: Library, forma: "anel" },
};
const ORDEM = ["primeiro", "rapido", "demorado", "tijolao", "serie", "nota10"];

/** Carimbos especiais de um livro lido, do mais raro ao mais comum. */
export function selosDoLivro(l: Livro, todos: Livro[]): SeloLivro[] {
  if (l.status !== "lido") return [];
  const ids: string[] = [];
  const ano = anoConclusao(l);
  const ref = (x: Livro) => (x.dataFim || x.criadoEm || "") + "|" + (x.criadoEm || "");
  const doAno = todos.filter(x => x.status === "lido" && anoConclusao(x) === ano).sort((a, b) => ref(a).localeCompare(ref(b)));
  if (ano && doAno[0]?.id === l.id) ids.push("primeiro");
  const dias = diasDeLeitura(l.dataInicio, l.dataFim);
  if (dias != null && dias <= 3) ids.push("rapido");
  if (dias != null && dias >= 45) ids.push("demorado");
  if ((l.paginas ?? 0) >= 500 && l.tipoProgresso !== "capitulos") ids.push("tijolao");
  if (l.serie) {
    const irmaos = todos.filter(x => x.serie === l.serie);
    if (irmaos.length >= 2 && irmaos.every(x => x.status === "lido") && [...irmaos].sort((a, b) => ref(a).localeCompare(ref(b))).pop()?.id === l.id) ids.push("serie");
  }
  if (l.nota === 10) ids.push("nota10");
  return ORDEM.filter(i => ids.includes(i)).map(id => ({ id, ...DEF[id] }));
}

/** Mapa id do livro → carimbos, calculado uma vez para a estante inteira. */
export function useSelosPorLivro(livros: Livro[]) {
  return useMemo(() => new Map(livros.map(l => [l.id, selosDoLivro(l, livros)])), [livros]);
}

/** Pequeno carimbo especial no topo da capa (o mais raro do livro). */
export function SeloDeCapa({ selos }: { selos: SeloLivro[] }) {
  const s = selos[0];
  if (!s) return null;
  return <span className="carimbo carimbo-especial" aria-hidden><Carimbo s={{ ...s, data: "x" }} tamanho={100} semData forte /></span>;
}

/** Seção do detalhe: os carimbos especiais que o livro ganhou. */
export default function SelosEspeciais({ livro, todos }: { livro: Livro; todos: Livro[] }) {
  const selos = useMemo(() => selosDoLivro(livro, todos), [livro, todos]);
  if (!selos.length) return null;
  return (
    <div style={{ marginBottom: 24 }}>
      <div className="eyebrow" style={{ marginBottom: 10 }}>Carimbos deste livro</div>
      <ul className="carimbos-livro" aria-label="Carimbos especiais deste livro">
        {selos.map((s, i) => (
          <li key={s.id} style={{ "--rot": `${[-6, 5, -3, 7][i % 4]}deg` } as React.CSSProperties}>
            <span className="selo-redondo" style={{ width: 86, height: 86 }} aria-hidden><Carimbo tamanho={86} forte semData s={{ ...s, data: "x" }} /></span>
            <span><b className="carimbo-nome">{s.nome}</b><span className="carimbo-dica" style={{ display: "block" }}>{s.dica}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
