"use client";

import { useEffect, useState } from "react";
import type { Livro } from "@/lib/types";
import { registrarProgresso } from "@/lib/store";
import { unidade } from "@/lib/utils";

/** Slider + campo numérico; grava (e registra no histórico) ao soltar. */
export default function ProgressoControle({ livro, compacto = false }: { livro: Livro; compacto?: boolean }) {
  const total = livro.paginas ?? 0;
  const [v, setV] = useState(livro.paginasLidas ?? 0);
  useEffect(() => setV(livro.paginasLidas ?? 0), [livro.paginasLidas]);
  if (!total) return null;

  const salvar = (n: number) => { if (n !== (livro.paginasLidas ?? 0)) registrarProgresso(livro, n); };
  const pct = Math.round((v / total) * 100);
  if (livro.doClube) return (
    <div>
      <span className="eyebrow">{pct}% · {v} de {total} {unidade(livro)} (no clube)</span>
      <div className="progress-line" style={{ marginTop: 10 }}><i style={{ width: `${pct}%` }} /></div>
    </div>
  );

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
        <span className="eyebrow">{pct}% · {unidade(livro)}</span>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700 }}>
          <input className="input" type="number" inputMode="numeric" aria-label="Quanto já li" min={0} max={total} value={v}
            style={{ width: 84, padding: "6px 10px", textAlign: "right" }}
            onChange={e => setV(Math.min(total, Math.max(0, Number(e.target.value) || 0)))}
            onBlur={() => salvar(v)} onKeyDown={e => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
          <span className="muted">/ {total}</span>
        </label>
      </div>
      <input type="range" aria-label="Progresso da leitura" min={0} max={total} value={v}
        onChange={e => setV(Number(e.target.value))}
        onPointerUp={() => salvar(v)} onKeyUp={() => salvar(v)} onTouchEnd={() => salvar(v)}
        style={{ width: "100%", accentColor: "var(--accent)", cursor: "pointer", display: compacto ? "none" : "block" }} />
      {compacto && <div className="progress-line"><i style={{ width: `${pct}%` }} /></div>}
    </div>
  );
}
