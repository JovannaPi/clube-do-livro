"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Dices, X } from "lucide-react";
import type { Colecao, Livro } from "@/lib/types";
import { cabeNaSemana, ritmoDiario } from "@/lib/utils";
import { mudarStatus } from "@/lib/store";
import { useEscape } from "@/lib/hooks";
import Capa from "./Capa";

type Tamanho = "qualquer" | "curto" | "longo";

/** "Me surpreenda": sorteia o próximo livro da fila, com filtros. */
export default function Sorteio({ livros, colecoes, onAbrir, onFechar }: { livros: Livro[]; colecoes: Colecao[]; onAbrir: (id: string) => void; onFechar: () => void }) {
  useEscape(true, onFechar);
  const [tamanho, setTamanho] = useState<Tamanho>("qualquer");
  const [colecao, setColecao] = useState("");
  const [semana, setSemana] = useState(false);
  const [sorteado, setSorteado] = useState<Livro | null>(null);
  const [girando, setGirando] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>();

  const ritmo = useMemo(() => livros.filter(l => l.status === "lendo").reduce((s, l) => s + ritmoDiario(l), 0), [livros]);
  const pool = useMemo(() => livros.filter(l => l.status === "quero_ler"
    && (tamanho === "qualquer" || (l.paginas != null && (tamanho === "curto" ? l.paginas <= 250 : l.paginas >= 450)))
    && (!colecao || l.colecoes?.includes(colecao))
    && (!semana || cabeNaSemana(l, ritmo))), [livros, tamanho, colecao, semana, ritmo]);

  useEffect(() => () => clearInterval(timer.current), []);
  useEffect(() => { setSorteado(null); }, [tamanho, colecao, semana]);

  function sortear() {
    if (!pool.length) return;
    clearInterval(timer.current);
    const final = pool[Math.floor(Math.random() * pool.length)];
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduzido || pool.length === 1) { setGirando(null); setSorteado(final); return; }
    setSorteado(null);
    let n = 0;
    timer.current = setInterval(() => {
      n++; setGirando(pool[Math.floor(Math.random() * pool.length)].titulo);
      if (n >= 14) { clearInterval(timer.current); setGirando(null); setSorteado(final); }
    }, 90);
  }

  async function comecar(l: Livro) { await mudarStatus(l, "lendo"); onFechar(); onAbrir(l.id); }

  return (
    <div className="overlay center" onClick={onFechar}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label="Me surpreenda" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <h2 className="display" style={{ fontSize: 28 }}>Me surpreenda</h2>
          <button className="icon-btn" onClick={onFechar} aria-label="Fechar"><X size={18} /></button>
        </div>
        <div style={{ display: "grid", gap: 12, marginBottom: 16 }}>
          <div className="seg" role="group" aria-label="Tamanho" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
            {([["qualquer", "Qualquer"], ["curto", "Curto (até 250)"], ["longo", "Longo (450+)"]] as const).map(([v, n]) => <button key={v} aria-pressed={tamanho === v} onClick={() => setTamanho(v)}>{n}</button>)}
          </div>
          {colecoes.length > 0 && (
            <label className="field"><span>Da coleção</span>
              <select className="input" value={colecao} onChange={e => setColecao(e.target.value)}>
                <option value="">Todas</option>
                {colecoes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </label>
          )}
          <button className="chip" aria-pressed={semana} onClick={() => setSemana(s => !s)} style={{ justifySelf: "start" }}>Dá para terminar em uma semana</button>
        </div>

        <div className="sorteio-palco" aria-live="polite">
          {girando ? <div className="display sorteio-girando">{girando}</div>
            : sorteado ? (
              <div className="sorteio-resultado">
                <div style={{ width: 110 }}><Capa livro={sorteado} /></div>
                <div style={{ minWidth: 0 }}>
                  <div className="eyebrow">Que tal…</div>
                  <div className="display" style={{ fontSize: 30, lineHeight: 1 }}>{sorteado.titulo}</div>
                  <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{sorteado.autor}{sorteado.paginas ? ` · ${sorteado.paginas} págs` : ""}</div>
                </div>
              </div>
            ) : <p className="muted" style={{ margin: 0, textAlign: "center" }}>{pool.length ? `${pool.length} ${pool.length === 1 ? "livro combina" : "livros combinam"} com isso.` : "Nenhum livro da fila combina com esses filtros."}</p>}
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
          <button className="btn btn-primary" style={{ flex: 1 }} disabled={!pool.length || !!girando} onClick={sortear}><Dices size={16} /> {sorteado ? "Sortear outro" : "Sortear"}</button>
          {sorteado && <button className="btn" style={{ flex: 1 }} onClick={() => comecar(sorteado)}>Começar a ler</button>}
        </div>
      </div>
    </div>
  );
}
