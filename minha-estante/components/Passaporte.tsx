"use client";

import { useMemo } from "react";
import { Award, BookOpen, Clock, Flame, Infinity as Infinito, Library, Mountain, Quote, Star, Trophy, type LucideIcon } from "lucide-react";
import { Carimbo, type Forma } from "./Carimbo";
import type { Frase, Livro, Meta } from "@/lib/types";
import { anoConclusao, diasDeLeituraRegistrados, formatarData, isoLocal, minutosTotais } from "@/lib/utils";

type Selo = { id: string; nome: string; curto: string; dica: string; cor: string; Icone: LucideIcon; forma: Forma; data?: string | null };

/** Dia em que uma sequência de `n` dias seguidos foi completada pela primeira vez. */
function diaDaMaratona(dias: Set<string>, n: number): string | null {
  let corrente = 0, ant: Date | null = null;
  for (const k of [...dias].sort()) {
    const [a, m, d] = k.split("-").map(Number); const dt = new Date(a, m - 1, d);
    corrente = ant && Math.round((dt.getTime() - ant.getTime()) / 86_400_000) === 1 ? corrente + 1 : 1;
    if (corrente >= n) return isoLocal(dt);
    ant = dt;
  }
  return null;
}

/** N-ésimo item de uma lista de datas ISO, em ordem cronológica. */
const enesima = (datas: (string | undefined)[], n: number) => { const o = datas.filter((x): x is string => !!x).sort(); return o.length >= n ? o[n - 1] : null; };

/** Cartela de selos carimbados: cada meta batida ganha carimbo com data e cor próprias. */
export default function Passaporte({ livros, frases, meta, ano }: { livros: Livro[]; frases: Frase[]; meta: Meta; ano: number }) {
  const selos = useMemo<Selo[]>(() => {
    const lidos = livros.filter(l => l.status === "lido" && anoConclusao(l) === ano);
    const datasLidos = lidos.map(l => l.dataFim || l.criadoEm?.slice(0, 10));
    const grosso = lidos.filter(l => (l.paginas ?? 0) >= 500 && l.tipoProgresso !== "capitulos").sort((a, b) => (a.dataFim ?? "").localeCompare(b.dataFim ?? ""))[0];
    const frasesAno = frases.filter(f => f.criadoEm.startsWith(String(ano)));
    const dias = new Set([...diasDeLeituraRegistrados(livros)].filter(d => d.startsWith(String(ano))));
    const series = new Map<string, Livro[]>();
    livros.forEach(l => { if (l.serie) series.set(l.serie, [...(series.get(l.serie) ?? []), l]); });
    const serieCompleta = [...series.values()].filter(v => v.length >= 2 && v.every(l => l.status === "lido"))
      .map(v => v.map(l => l.dataFim ?? "").sort().pop() || null).filter(d => d && d.startsWith(String(ano))).sort()[0] ?? null;
    const dezNotas = lidos.filter(l => l.nota === 10).map(l => l.dataFim).filter(Boolean) as string[];
    const metaBatida = meta.ano === ano && meta.meta > 0 ? enesima(datasLidos, meta.meta) : null;
    const horas = minutosTotais(livros, ano);
    return [
      { id: "primeiro", nome: "Primeiro do ano", curto: "PRIMEIRO DO ANO", Icone: BookOpen, forma: "festonado", dica: `Termine o primeiro livro de ${ano}`, cor: "#c4476a", data: enesima(datasLidos, 1) },
      { id: "cinco", nome: "Cinco na estante", curto: "CINCO NA ESTANTE", Icone: Library, forma: "anel", dica: "Termine 5 livros no ano", cor: "#2f8f67", data: enesima(datasLidos, 5) },
      { id: "dez", nome: "Dezena", curto: "DEZENA", Icone: Trophy, forma: "festonado", dica: "Termine 10 livros no ano", cor: "#5b8fd6", data: enesima(datasLidos, 10) },
      { id: "maratona", nome: "Maratona de 7 dias", curto: "7 DIAS SEGUIDOS", Icone: Flame, forma: "pontilhado", dica: "Leia 7 dias seguidos", cor: "#d9822b", data: diaDaMaratona(dias, 7) },
      { id: "tijolao", nome: "Tijolão", curto: "TIJOLÃO", Icone: Mountain, forma: "postal", dica: "Termine um livro de 500+ páginas", cor: "#8e5bd6", data: grosso?.dataFim ?? null },
      { id: "citacoes", nome: "Colecionadora de frases", curto: "COLECIONADORA", Icone: Quote, forma: "anel", dica: "Guarde 5 citações no ano", cor: "#b0802f", data: enesima(frasesAno.map(f => f.criadoEm.slice(0, 10)), 5) },
      { id: "dez10", nome: "Nota dez", curto: "NOTA DEZ", Icone: Star, forma: "pontilhado", dica: "Dê nota 10 a um livro", cor: "#d9577a", data: dezNotas.sort()[0] ?? null },
      { id: "serie", nome: "Série completa", curto: "SÉRIE COMPLETA", Icone: Infinito, forma: "postal", dica: "Leia todos os volumes de uma série", cor: "#3a8fa3", data: serieCompleta },
      { id: "horas", nome: "Dez horas de leitura", curto: "10 HORAS", Icone: Clock, forma: "anel", dica: "Some 10 horas no cronômetro", cor: "#6b8e23", data: horas >= 600 ? (livros.flatMap(l => (l.registros ?? []).filter(r => r.minutos).map(r => r.data)).sort().pop() ?? null) : null },
      { id: "meta", nome: "Meta do ano batida", curto: "META BATIDA", Icone: Award, forma: "festonado", dica: meta.ano === ano ? `Chegue a ${meta.meta} livros em ${ano}` : "Defina uma meta para o ano", cor: "#c0392b", data: metaBatida },
    ];
  }, [livros, frases, meta, ano]);

  const ganhos = selos.filter(s => s.data).length;
  return (
    <section className="card reveal passaporte" style={{ "--i": 2, padding: 28, marginTop: 18 } as React.CSSProperties} aria-label="Passaporte literário">
      <div className="section-head"><h2 className="h2">Passaporte literário</h2><span className="muted" style={{ fontSize: 13 }}>{ganhos} de {selos.length} carimbos · {ano}</span></div>
      <p className="muted" style={{ fontSize: 14, margin: "0 0 20px" }}>{ganhos ? "Cada conquista vira um carimbo com a data em que aconteceu." : "As páginas ainda estão em branco. O primeiro carimbo chega com o primeiro livro terminado."}</p>
      <ul className="carimbos">
        {selos.map((s, i) => (
          <li key={s.id} className="carimbo-item" data-ganho={!!s.data} style={{ "--c": s.cor, "--rot": `${[-7, 5, -3, 8, -5, 3][i % 6]}deg` } as React.CSSProperties} aria-label={s.data ? `${s.nome}, conquistado em ${formatarData(s.data)}` : `${s.nome}, ainda não conquistado`}>
            <span className="selo-redondo" aria-hidden><Carimbo s={s} /></span>
            <span className="carimbo-nome">{s.nome}</span>
            <span className="carimbo-dica">{s.data ? formatarData(s.data) : s.dica}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
