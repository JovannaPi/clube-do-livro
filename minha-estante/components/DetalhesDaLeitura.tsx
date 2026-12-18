"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Livro } from "@/lib/types";
import { atualizarLivro } from "@/lib/store";
import { CLIMAS, RITMOS, formatarData, hoje } from "@/lib/utils";

/** "Parei na página…" para livros abandonados. */
export function ParouNaPagina({ livro }: { livro: Livro }) {
  const cap = livro.tipoProgresso === "capitulos";
  const [v, setV] = useState(String(livro.paginasLidas ?? ""));
  useEffect(() => setV(String(livro.paginasLidas ?? "")), [livro.paginasLidas]);
  function salvar() {
    const n = v === "" ? undefined : Math.max(0, Math.min(livro.paginas ?? Infinity, Math.round(Number(v)) || 0));
    if (n !== livro.paginasLidas) atualizarLivro(livro.id, { paginasLidas: n });
  }
  return (
    <div className="parou" style={{ marginBottom: 24 }}>
      <label className="field" style={{ maxWidth: 260 }}>
        <span>{cap ? "Parei no capítulo" : "Parei na página"}{livro.paginas ? ` (de ${livro.paginas})` : ""}</span>
        <input className="input" type="number" min={0} max={livro.paginas} value={v} onChange={e => setV(e.target.value)} onBlur={salvar} onKeyDown={e => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
      </label>
      <p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>Abandonar não é falhar: livro abandonado não conta no desafio nem na meta do ano.{livro.abandonadoEm ? ` Deixado de lado em ${formatarData(livro.abandonadoEm)}.` : ""}</p>
    </div>
  );
}

/** Como foi a leitura: climas (vários) e ritmo (um). */
export function ClimaRitmo({ livro }: { livro: Livro }) {
  const climas = livro.clima ?? [];
  const alternar = (c: string) => { const n = climas.includes(c) ? climas.filter(x => x !== c) : [...climas, c]; atualizarLivro(livro.id, { clima: n.length ? n : undefined }); };
  return (
    <div style={{ marginBottom: 24 }}>
      <div className="eyebrow" style={{ marginBottom: 10 }}>Como foi a leitura</div>
      <div className="chips" role="group" aria-label="Clima do livro" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        {CLIMAS.map(c => <button key={c} className="chip" aria-pressed={climas.includes(c)} onClick={() => alternar(c)}>{c}</button>)}
      </div>
      <div className="chips" role="group" aria-label="Ritmo da leitura" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Ritmo:</span>
        {RITMOS.map(r => <button key={r.id} className="chip" aria-pressed={livro.ritmo === r.id} onClick={() => atualizarLivro(livro.id, { ritmo: livro.ritmo === r.id ? undefined : r.id })}>{r.nome}</button>)}
      </div>
    </div>
  );
}

/** Releituras: várias datas no mesmo livro, sem duplicar o título. */
export function Releituras({ livro }: { livro: Livro }) {
  const [data, setData] = useState(hoje());
  const lista = [...(livro.releituras ?? [])].sort();
  const vezes = 1 + lista.length;
  return (
    <div style={{ marginBottom: 24 }}>
      <div className="eyebrow" style={{ marginBottom: 10 }}>Releituras · {vezes === 1 ? "lido 1 vez" : `lido ${vezes} vezes`}</div>
      {lista.length > 0 && (
        <ul className="releituras" aria-label="Datas das releituras" style={{ listStyle: "none", margin: "0 0 10px", padding: 0, display: "grid", gap: 6 }}>
          {lista.map(d => (
            <li key={d} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
              <span>Releitura em <b>{formatarData(d)}</b></span>
              <button className="btn btn-sm btn-ghost" aria-label={`Remover releitura de ${formatarData(d)}`} onClick={() => atualizarLivro(livro.id, { releituras: lista.filter(x => x !== d).length ? lista.filter(x => x !== d) : undefined })}><X size={13} /></button>
            </li>
          ))}
        </ul>
      )}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <input className="input" type="date" aria-label="Data da releitura" max={hoje()} value={data} onChange={e => setData(e.target.value)} style={{ width: "auto" }} />
        <button className="btn btn-sm" disabled={!data || lista.includes(data)} onClick={() => atualizarLivro(livro.id, { releituras: [...lista, data].sort() })}>Li de novo</button>
      </div>
      <p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>Releituras ficam guardadas aqui e não contam de novo no desafio.</p>
    </div>
  );
}
