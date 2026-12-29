"use client";

import { useEffect, useMemo, useState } from "react";
import { Flame, Minus, MoreHorizontal, Plus, Target, BellRing, Timer, X } from "lucide-react";
import type { Livro, Meta } from "@/lib/types";
import { salvarMeta } from "@/lib/store";
import { concluidosNoMes, diasDeLeituraRegistrados, isoLocal, livrosParados, mesAtual, minutosDoDia, sequencias } from "@/lib/utils";

const CHAVE = "estante-lembretes";
type Dispensados = Record<string, string>; // id do livro → data (AAAA-MM-DD) até quando fica oculto

function lerDispensados(): Dispensados {
  try { return JSON.parse(localStorage.getItem(CHAVE) || "{}"); } catch { return {}; }
}

/** Desafio do mês + sequência de leitura. */
export function Desafios({ livros, meta }: { livros: Livro[]; meta: Meta }) {
  const feitos = concluidosNoMes(livros, mesAtual());
  const alvo = meta.metaMensal;
  const pct = alvo ? Math.min(100, Math.round((feitos / alvo) * 100)) : 0;
  const seq = useMemo(() => sequencias(diasDeLeituraRegistrados(livros)), [livros]);
  const ajustar = (n: number) => salvarMeta({ ...meta, metaMensal: Math.max(1, (alvo ?? 0) + n) });
  const dias = useMemo(() => new Set(diasDeLeituraRegistrados(livros)), [livros]);
  const ultimos = useMemo(() => Array.from({ length: 14 }, (_, k) => {
    const dt = new Date(); dt.setDate(dt.getDate() - (13 - k));
    const iso = isoLocal(dt);
    return { iso, on: dias.has(iso), hoje: k === 13, letra: "DSTQQSS"[dt.getDay()] };
  }), [dias]);
  const [editando, setEditando] = useState<"mes" | "tempo" | null>(null);
  const alternar = (k: "mes" | "tempo") => setEditando(e => (e === k ? null : k));
  const metaMin = meta.metaMinutos;
  const minHoje = minutosDoDia(livros, isoLocal());
  const pctMin = metaMin ? Math.min(100, Math.round((minHoje / metaMin) * 100)) : 0;
  const ajustarMin = (n: number) => salvarMeta({ ...meta, metaMinutos: Math.max(5, (metaMin ?? 15) + n) });
  const diasTempo = useMemo(() => Array.from({ length: 14 }, (_, k) => {
    const dt = new Date(); dt.setDate(dt.getDate() - (13 - k));
    const iso = isoLocal(dt);
    return { iso, on: !!metaMin && minutosDoDia(livros, iso) >= metaMin, hoje: k === 13, letra: "DSTQQSS"[dt.getDay()] };
  }), [livros, metaMin]);
  const nomeMes = new Date().toLocaleDateString("pt-BR", { month: "long" });

  return (
    <div className="desafios">
      <section className="postit taped stat" data-w="rose" aria-label="Desafio do mês">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Target size={16} color="var(--accent)" /><span className="eyebrow">Desafio de {nomeMes}</span></div>
        <button className="pontos" aria-label="Editar desafio do mês" aria-expanded={editando === "mes"} onClick={() => alternar("mes")}><MoreHorizontal size={18} /></button>
        {alvo ? (
          <>
            <div className="n" style={{ marginTop: 12 }}>{feitos}<span className="muted" style={{ fontSize: 20 }}>/{alvo}</span></div>
            <div className="progress-line" style={{ margin: "12px 0 8px" }}><i style={{ width: `${pct}%` }} /></div>
            <div className="l" style={{ margin: 0 }}>{feitos >= alvo ? "Desafio cumprido! 🎉" : `Faltam ${alvo - feitos} ${alvo - feitos === 1 ? "livro" : "livros"} neste mês`}</div>
          </>
        ) : <div className="l" style={{ marginTop: 12 }}>Defina quantos livros quer concluir por mês. Toque nos pontinhos para editar.</div>}
        {editando === "mes" && <div className="edicao-meta" style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
          {alvo ? <>
            <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => ajustar(-1)} aria-label="Diminuir desafio do mês"><Minus size={14} /></button>
            <span style={{ fontSize: 13, fontWeight: 700, minWidth: 64, textAlign: "center" }}>{alvo} por mês</span>
            <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => ajustar(1)} aria-label="Aumentar desafio do mês"><Plus size={14} /></button>
          </> : <button className="btn btn-sm btn-primary" onClick={() => ajustar(1)}><Plus size={14} /> Criar desafio</button>}
        </div>}
      </section>

      <section className="postit taped stat" data-w="sky" aria-label="Sequência de leitura">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Flame size={16} color={seq.atual ? "var(--brass)" : "var(--ink-soft)"} /><span className="eyebrow">Sequência</span></div>
        <div className="n" style={{ marginTop: 12 }}>{seq.atual}<span className="muted" style={{ fontSize: 20 }}> {seq.atual === 1 ? "dia" : "dias"}</span></div>
        <div className="l" style={{ marginTop: 10 }}>
          {seq.melhor === 0 ? "Atualize o progresso de um livro ou cronometre uma leitura para começar a contar."
            : seq.leuHoje ? `Você já leu hoje. Melhor sequência: ${seq.melhor}.` : seq.atual ? `Leia hoje para manter. Melhor sequência: ${seq.melhor}.` : `Melhor sequência: ${seq.melhor} ${seq.melhor === 1 ? "dia" : "dias"}.`}
        </div>
        <div className="habitos" aria-hidden>
          {ultimos.map(d => (
            <span key={d.iso} className="habito" data-hoje={d.hoje}><i data-on={d.on} />{d.letra}</span>
          ))}
        </div>
      </section>
      <section className="postit taped stat" data-w="sun" style={{ "--note": "var(--n-sky)", "--rot": "-.6deg" } as React.CSSProperties} aria-label="Meta de tempo">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Timer size={16} color="var(--accent)" /><span className="eyebrow">Tempo de leitura</span></div>
        <button className="pontos" aria-label="Editar meta de tempo" aria-expanded={editando === "tempo"} onClick={() => alternar("tempo")}><MoreHorizontal size={18} /></button>
        {metaMin ? (
          <>
            <div className="n" style={{ marginTop: 12 }}>{minHoje}<span className="muted" style={{ fontSize: 20 }}>/{metaMin} min</span></div>
            <div className="progress-line" style={{ margin: "12px 0 8px" }}><i style={{ width: `${pctMin}%` }} /></div>
            <div className="l" style={{ margin: 0 }}>{minHoje >= metaMin ? "Meta de hoje cumprida! 🌙" : `Faltam ${metaMin - minHoje} min hoje (use o cronômetro do modo leitura)`}</div>
            <div className="habitos" aria-hidden>
              {diasTempo.map(d => <span key={d.iso} className="habito" data-hoje={d.hoje}><i data-on={d.on} />{d.letra}</span>)}
            </div>
          </>
        ) : <div className="l" style={{ marginTop: 12 }}>Defina quantos minutos quer ler por dia. Toque nos pontinhos para editar.</div>}
        {editando === "tempo" && <div className="edicao-meta" style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
          {metaMin ? <>
            <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => ajustarMin(-5)} aria-label="Diminuir meta de tempo"><Minus size={14} /></button>
            <span style={{ fontSize: 13, fontWeight: 700, minWidth: 80, textAlign: "center" }}>{metaMin} min por dia</span>
            <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => ajustarMin(5)} aria-label="Aumentar meta de tempo"><Plus size={14} /></button>
          </> : <button className="btn btn-sm btn-primary" onClick={() => ajustarMin(5)}><Plus size={14} /> Criar meta de tempo</button>}
        </div>}
      </section>
    </div>
  );
}

/** Lembretes dentro do app: sequência em risco, livros parados e desafio do mês atrasado. */
export function Lembretes({ livros, meta, onAbrir }: { livros: Livro[]; meta: Meta; onAbrir: (id: string) => void }) {
  const [dispensados, setDispensados] = useState<Dispensados>({});
  useEffect(() => setDispensados(lerDispensados()), []);

  const hojeIso = isoLocal();
  const seq = useMemo(() => sequencias(diasDeLeituraRegistrados(livros)), [livros]);
  const parados = useMemo(() => livrosParados(livros).filter(p => (dispensados[p.livro.id] ?? "") <= hojeIso), [livros, dispensados, hojeIso]);

  const itens: { chave: string; texto: React.ReactNode; acao?: () => void; rotulo?: string; dispensar?: () => void }[] = [];

  if (seq.atual >= 2 && !seq.leuHoje) itens.push({ chave: "seq", texto: <>Leia hoje para manter sua sequência de <strong>{seq.atual} dias</strong>.</> });

  const alvo = meta.metaMensal;
  if (alvo) {
    const feitos = concluidosNoMes(livros, mesAtual());
    const hoje = new Date();
    const restam = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate() - hoje.getDate();
    if (feitos < alvo && restam <= 7) itens.push({ chave: "mes", texto: <>Faltam <strong>{alvo - feitos} {alvo - feitos === 1 ? "livro" : "livros"}</strong> para o desafio do mês e restam {restam === 0 ? "só hoje" : `${restam} ${restam === 1 ? "dia" : "dias"}`}.</> });
  }

  parados.slice(0, 3).forEach(({ livro, dias }) => itens.push({
    chave: livro.id,
    texto: <><strong>{livro.titulo}</strong> está parado há {dias} dias.</>,
    rotulo: "Abrir", acao: () => onAbrir(livro.id),
    dispensar: () => {
      const ate = new Date(); ate.setDate(ate.getDate() + 7);
      const novo = { ...lerDispensados(), [livro.id]: isoLocal(ate) };
      localStorage.setItem(CHAVE, JSON.stringify(novo)); setDispensados(novo);
    },
  }));

  if (!itens.length) return null;
  return (
    <section aria-label="Lembretes" className="lembretes">
      {itens.map(i => (
        <div key={i.chave} className="postit lembrete" role="status">
          <BellRing size={16} color="var(--brass)" style={{ flex: "none" }} />
          <span style={{ flex: 1, fontSize: 14 }}>{i.texto}</span>
          {i.acao && <button className="btn btn-sm" onClick={i.acao}>{i.rotulo}</button>}
          {i.dispensar && <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={i.dispensar} aria-label="Dispensar por 7 dias" title="Dispensar por 7 dias"><X size={14} /></button>}
        </div>
      ))}
    </section>
  );
}
