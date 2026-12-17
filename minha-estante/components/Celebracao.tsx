"use client";

import { useEffect, useMemo } from "react";
import { reduzMovimento } from "@/lib/hooks";

const CORES = ["#b0802f", "#5b2d8e", "#c4476a", "#2f8f67", "#e8c36a", "#8e5bd6"];

/** Chuva rápida de confete (omitida com movimento reduzido) + aviso. */
export default function Celebracao({ mensagem, onFim }: { mensagem: string; onFim: () => void }) {
  useEffect(() => { const t = setTimeout(onFim, 3200); return () => clearTimeout(t); }, [onFim]);
  const pecas = useMemo(() => Array.from({ length: 44 }, (_, i) => ({
    i, x: `${Math.round((Math.random() - 0.5) * 240)}px`, left: `${Math.random() * 100}%`,
    cor: CORES[i % CORES.length], d: `${1.4 + Math.random() * 1.2}s`, dl: `${Math.random() * 0.3}s`, r: `${360 + Math.random() * 540}deg`,
  })), []);
  return (
    <>
      {!reduzMovimento() && (
        <div className="confetti" aria-hidden>
          {pecas.map(p => <i key={p.i} style={{ left: p.left, background: p.cor, ["--x" as string]: p.x, ["--d" as string]: p.d, ["--dl" as string]: p.dl, ["--r" as string]: p.r }} />)}
        </div>
      )}
      <div className="toast" role="status">{mensagem}</div>
    </>
  );
}
