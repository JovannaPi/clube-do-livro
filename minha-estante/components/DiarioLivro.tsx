"use client";

import { useMemo } from "react";
import type { Frase, Livro } from "@/lib/types";
import { fmtNota, formatarData, unidade } from "@/lib/utils";

type Evento = { data: string; texto: string; extra?: string; tipo: "marco" | "leitura" | "frase" };

/** Como você viveu o livro: começo, dias de leitura, frases (com página) e fim. */
export function LinhaDoTempo({ livro, frases }: { livro: Livro; frases: Frase[] }) {
  const eventos = useMemo(() => {
    const ev: Evento[] = [];
    if (livro.dataInicio) ev.push({ data: livro.dataInicio, texto: "Começou a ler", tipo: "marco" });
    (livro.registros ?? []).forEach(r => {
      const partes = [r.paginas > 0 ? `${r.paginas} ${r.paginas === 1 ? unidade(livro).replace(/s$/, "") : unidade(livro)}` : "", r.minutos ? `${r.minutos} min` : ""].filter(Boolean);
      if (partes.length) ev.push({ data: r.data, texto: "Leitura do dia", extra: partes.join(" · "), tipo: "leitura" });
    });
    frases.filter(f => f.livro.trim().toLowerCase() === livro.titulo.trim().toLowerCase())
      .forEach(f => ev.push({ data: f.criadoEm.slice(0, 10), texto: `“${f.texto.length > 90 ? f.texto.slice(0, 90) + "…" : f.texto}”`, extra: f.pagina ? `p. ${f.pagina}` : undefined, tipo: "frase" }));
    if (livro.status === "lido" && livro.dataFim) ev.push({ data: livro.dataFim, texto: "Terminou o livro", extra: livro.nota ? `nota ${fmtNota(livro.nota)}/10` : undefined, tipo: "marco" });
    if (livro.status === "abandonado" && livro.abandonadoEm) ev.push({ data: livro.abandonadoEm, texto: "Deixou de lado", extra: livro.paginasLidas ? `parou em ${livro.paginasLidas} ${unidade(livro)}` : undefined, tipo: "marco" });
    (livro.releituras ?? []).forEach(d => ev.push({ data: d, texto: "Leu de novo", tipo: "marco" }));
    return ev.sort((a, b) => a.data.localeCompare(b.data));
  }, [livro, frases]);

  if (eventos.length < 2) return null;
  return (
    <div style={{ marginBottom: 22 }}>
      <div className="eyebrow" style={{ marginBottom: 10 }}>Linha do tempo</div>
      <ol className="tempo" aria-label="Linha do tempo da leitura">
        {eventos.map((e, i) => (
          <li key={i} data-tipo={e.tipo}>
            <span className="tempo-data">{formatarData(e.data)}</span>
            <span className="tempo-texto">{e.texto}</span>
            {e.extra && <span className="tempo-extra">{e.extra}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Carimbos: um por capítulo (mangás/webtoons) e um por volume da série. */
export function Selos({ livro, todos }: { livro: Livro; todos: Livro[] }) {
  const serie = useMemo(() => livro.serie ? todos.filter(l => l.serie === livro.serie).sort((a, b) => (a.volume ?? 0) - (b.volume ?? 0)) : [], [livro.serie, todos]);
  const capitulos = livro.tipoProgresso === "capitulos" && livro.paginas && livro.paginas <= 240 ? livro.paginas : 0;
  if (serie.length < 2 && !capitulos) return null;
  const lidosSerie = serie.filter(l => l.status === "lido").length;

  return (
    <div style={{ marginBottom: 22 }}>
      {serie.length >= 2 && (
        <>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Selos da série · {lidosSerie} de {serie.length}</div>
          <div className="selos" role="list" aria-label={`Volumes de ${livro.serie}`}>
            {serie.map(l => (
              <span key={l.id} role="listitem" className="selo" data-s={l.status} data-atual={l.id === livro.id} title={`${l.titulo}${l.volume ? ` (vol. ${l.volume})` : ""}`}>
                <b>{l.volume ?? "·"}</b>{l.status === "lido" && <small>LIDO</small>}
              </span>
            ))}
          </div>
        </>
      )}
      {capitulos > 0 && (
        <div style={{ marginTop: serie.length >= 2 ? 16 : 0 }}>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Capítulos lidos · {livro.paginasLidas ?? 0} de {capitulos}</div>
          <div className="selos pequenos" role="img" aria-label={`${livro.paginasLidas ?? 0} de ${capitulos} capítulos`}>
            {Array.from({ length: capitulos }, (_, i) => <i key={i} data-on={i < (livro.paginasLidas ?? 0)} />)}
          </div>
        </div>
      )}
    </div>
  );
}
