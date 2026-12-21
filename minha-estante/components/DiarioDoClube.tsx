"use client";

import { useEffect, useState } from "react";
import type { Livro } from "@/lib/types";
import { lerDiarioClube, salvarDiarioClube } from "@/lib/clube";

const EMOCOES = ["❤", "😭", "😲", "😡", "🤔", "😂", "😰", "🥰", "😤", "🤯"];

/** Escreve o diário de um capítulo direto no clube do livro (mesmo lugar do calendário). */
export default function DiarioDoClube({ livro }: { livro: Livro }) {
  const total = livro.paginas ?? 99;
  const [cap, setCap] = useState(() => Math.min(total, (livro.paginasLidas ?? 0) + 1));
  const [impressao, setImpressao] = useState("");
  const [frase, setFrase] = useState("");
  const [emocoes, setEmocoes] = useState<string[]>([]);
  const [estado, setEstado] = useState<"carregando" | "pronto" | "salvando" | "salvo" | "erro">("carregando");

  useEffect(() => {
    let vivo = true; setEstado("carregando");
    lerDiarioClube(livro.id, cap).then(d => {
      if (!vivo) return;
      setImpressao(d.impressao); setFrase(d.frase); setEmocoes(d.emocoes); setEstado("pronto");
    }).catch(() => vivo && setEstado("erro"));
    return () => { vivo = false; };
  }, [livro.id, cap]);

  async function salvar() {
    setEstado("salvando");
    try { await salvarDiarioClube(livro.id, livro.titulo, cap, { impressao, emocoes, frase }); setEstado("salvo"); }
    catch { setEstado("erro"); }
  }
  const alternar = (e: string) => setEmocoes(x => x.includes(e) ? x.filter(y => y !== e) : [...x, e]);
  const vazio = !impressao.trim() && !frase.trim() && !emocoes.length;

  return (
    <section style={{ marginBottom: 20 }} aria-label="Diário do clube">
      <div className="eyebrow" style={{ marginBottom: 8 }}>Diário do clube · escreve direto no calendário</div>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 700, marginBottom: 10 }}>
        Capítulo
        <input className="input" type="number" inputMode="numeric" aria-label="Capítulo do diário" min={1} max={total} value={cap}
          style={{ width: 84, padding: "6px 10px" }}
          onChange={e => setCap(Math.min(total, Math.max(1, Number(e.target.value) || 1)))} />
      </label>
      <textarea className="input" rows={4} aria-label="Impressão geral" placeholder="O que você achou deste capítulo?" value={impressao}
        onChange={e => { setImpressao(e.target.value); setEstado("pronto"); }} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }} role="group" aria-label="Como você se sentiu">
        {EMOCOES.map(e => <button key={e} className="chip" aria-pressed={emocoes.includes(e)} aria-label={`Emoção ${e}`} onClick={() => { alternar(e); setEstado("pronto"); }}>{e}</button>)}
      </div>
      <textarea className="input" rows={2} aria-label="Frase favorita" placeholder="A frase que mais te marcou…" value={frase}
        onChange={e => { setFrase(e.target.value); setEstado("pronto"); }} />
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10 }}>
        <button className="btn btn-primary btn-sm" disabled={vazio || estado === "carregando" || estado === "salvando"} onClick={salvar}>
          {estado === "salvando" ? "Salvando…" : "Salvar no clube"}
        </button>
        <span role="status" className="muted" style={{ fontSize: 13 }}>
          {estado === "salvo" ? "✓ Salvo no clube" : estado === "erro" ? "Não consegui falar com o clube. Tente de novo." : ""}
        </span>
      </div>
    </section>
  );
}
