"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Minus, Pause, Play, Plus, Quote, X } from "lucide-react";
import type { Livro } from "@/lib/types";
import { criarFrase, mudarStatus, registrarMinutos, registrarProgresso } from "@/lib/store";
import { hoje, unidade } from "@/lib/utils";
import { useEscape } from "@/lib/hooks";
import Capa from "./Capa";
import { GatoLendo } from "./Ilustracoes";

type Props = { livro: Livro; onFechar: () => void; onConcluido: (l: Livro) => void };
type Cronometro = { livroId: string; acumulado: number; inicio: number | null };
const CHAVE = "estante-cronometro";

const lerCrono = (id: string): Cronometro => {
  try { const c = JSON.parse(localStorage.getItem(CHAVE) || "null"); if (c && c.livroId === id) return c; } catch { /* ignora */ }
  return { livroId: id, acumulado: 0, inicio: null };
};
const fmt = (ms: number) => {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/** Tela de foco para quem está lendo agora: página atual, cronômetro e frase rápida. */
export default function ModoLeitura({ livro, onFechar, onConcluido }: Props) {
  const clube = !!livro.doClube; // livro do clube: aqui só cronômetro e frases; progresso e status ficam no clube
  const total = clube ? 0 : livro.paginas ?? 0;
  const [pos, setPos] = useState(livro.paginasLidas ?? 0);
  const [inicial] = useState(livro.paginasLidas ?? 0);
  const [salvo, setSalvo] = useState(true);
  const [crono, setCrono] = useState<Cronometro>(() => lerCrono(livro.id));
  const [, forcar] = useState(0);
  const [fraseAberta, setFraseAberta] = useState(false);
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const livroRef = useRef(livro); livroRef.current = livro;
  const posRef = useRef(pos); posRef.current = pos;
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const decorrido = crono.acumulado + (crono.inicio ? Date.now() - crono.inicio : 0);
  const rodando = crono.inicio !== null;

  // persiste o cronômetro (sobrevive a recarregar a página ou trocar de app)
  useEffect(() => { localStorage.setItem(CHAVE, JSON.stringify(crono)); }, [crono]);
  useEffect(() => {
    if (!rodando) return;
    const t = setInterval(() => forcar(n => n + 1), 1000);
    return () => clearInterval(t);
  }, [rodando]);

  // mantém a tela acesa enquanto o cronômetro roda
  useEffect(() => {
    if (!rodando || !("wakeLock" in navigator)) return;
    let lock: { release: () => Promise<void> } | null = null;
    const pedir = async () => { try { lock = await (navigator as unknown as { wakeLock: { request: (t: string) => Promise<typeof lock> } }).wakeLock.request("screen"); } catch { /* sem suporte ou negado */ } };
    pedir();
    const volta = () => document.visibilityState === "visible" && pedir();
    document.addEventListener("visibilitychange", volta);
    return () => { document.removeEventListener("visibilitychange", volta); lock?.release().catch(() => {}); };
  }, [rodando]);

  const gravar = useCallback(async (): Promise<Livro> => {
    let l = livroRef.current;
    if (posRef.current !== (l.paginasLidas ?? 0)) l = { ...l, ...(await registrarProgresso(l, posRef.current)) };
    setSalvo(true);
    return l; // livro já com o que acabou de ser gravado
  }, []);
  const mover = (n: number) => {
    const v = Math.min(total || Infinity, Math.max(0, Math.round(n) || 0));
    setPos(v); setSalvo(false);
    clearTimeout(timer.current); timer.current = setTimeout(gravar, 800);
  };
  const fechar = useCallback(async () => {
    clearTimeout(timer.current);
    await gravar();
    onFechar();
  }, [gravar, onFechar]);
  useEscape(true, fechar);

  const alternar = () => setCrono(c => c.inicio
    ? { ...c, acumulado: c.acumulado + (Date.now() - c.inicio), inicio: null }
    : { ...c, inicio: Date.now() });

  async function encerrarSessao() {
    const ms = decorrido;
    setCrono({ livroId: livro.id, acumulado: 0, inicio: null });
    clearTimeout(timer.current);
    const atual = await gravar();
    const min = Math.round(ms / 60000);
    if (min > 0) await registrarMinutos(atual, min);
    const lidas = Math.max(0, pos - inicial);
    setAviso(`Sessão guardada: ${min} min${lidas ? ` · ${lidas} ${unidade(livro)}` : ""}${min > 0 && lidas ? ` · ~${Math.round((lidas / ms) * 3600000)} por hora` : ""}.`);
  }

  async function guardarFrase() {
    if (!texto.trim()) return;
    await criarFrase({ texto: texto.trim(), livro: livro.titulo, autor: livro.autor, pagina: total && pos > 0 ? pos : undefined });
    setTexto(""); setFraseAberta(false); setAviso(`Frase guardada no caderno${total && pos > 0 ? ` (página ${pos})` : ""}.`);
  }
  async function concluir() {
    clearTimeout(timer.current);
    const registros = await registrarMinutos(livro, Math.round(decorrido / 60000));
    setCrono({ livroId: livro.id, acumulado: 0, inicio: null });
    // com os minutos já gravados; senão o "lido" regravaria os registros antigos e apagaria o tempo da sessão
    await mudarStatus({ ...livro, registros, paginasLidas: total ? total : livro.paginasLidas }, "lido");
    onConcluido(livro);
    onFechar();
  }

  const pct = total ? Math.round((pos / total) * 100) : 0;
  const hojePg = useMemo(() => livro.registros?.find(r => r.data === hoje())?.paginas ?? 0, [livro.registros]);

  return (
    <div className="leitura" role="dialog" aria-modal="true" aria-label={`Lendo ${livro.titulo}`}>
      <div className="leitura-topo">
        <span className="eyebrow">Lendo agora</span>
        <button className="icon-btn" onClick={fechar} aria-label="Sair do modo leitura"><X size={18} /></button>
      </div>

      <div className="leitura-corpo">
        <div className="leitura-capa"><Capa livro={livro} /></div>
        <GatoLendo largura={96} />
        <h2 className="leitura-titulo">{livro.titulo}</h2>
        {livro.autor && <div className="muted" style={{ fontSize: 14 }}>{livro.autor}</div>}

        {total > 0 ? (
          <section className="leitura-pagina" aria-label="Progresso da leitura">
            <div className="leitura-passos">
              <button className="icon-btn" onClick={() => mover(pos - 1)} aria-label="Voltar uma página"><Minus size={20} /></button>
              <label className="leitura-num">
                <input className="input" type="number" inputMode="numeric" aria-label="Página atual" min={0} max={total} value={pos}
                  onChange={e => mover(Number(e.target.value))} />
                <span>de {total} {unidade(livro)}</span>
              </label>
              <button className="icon-btn" onClick={() => mover(pos + 1)} aria-label="Avançar uma página"><Plus size={20} /></button>
            </div>
            <div className="leitura-atalhos">
              {[5, 10, 20, 50].map(n => <button key={n} className="chip" onClick={() => mover(pos + n)} aria-label={`Somar ${n}`}>+{n}</button>)}
            </div>
            <div className="progress-line" aria-hidden><i style={{ width: `${pct}%` }} /></div>
            <div className="leitura-meta">{pct}% · {salvo ? "salvo" : "salvando…"}{hojePg ? ` · hoje: ${hojePg}` : ""}</div>
          </section>
        ) : <p className="muted" style={{ fontSize: 14 }}>{clube ? "Livro do clube: o progresso você atualiza no calendário. Aqui conta o seu tempo de leitura." : "Este livro não tem total de páginas; use o cronômetro e as frases."}</p>}

        <section className="leitura-crono" aria-label="Cronômetro">
          <div className="leitura-tempo" aria-live="off">{fmt(decorrido)}</div>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <button className="btn btn-primary" onClick={alternar}>{rodando ? <><Pause size={16} /> Pausar</> : <><Play size={16} /> {decorrido ? "Continuar" : "Começar a ler"}</>}</button>
            {decorrido > 0 && <button className="btn" onClick={encerrarSessao}><Check size={16} /> Encerrar sessão</button>}
          </div>
        </section>

        {aviso && <p role="status" className="leitura-aviso">{aviso}</p>}

        <div className="leitura-extras">
          {!fraseAberta
            ? <button className="btn btn-sm" onClick={() => setFraseAberta(true)}><Quote size={14} /> Anotar uma frase</button>
            : (
              <div className="leitura-frase">
                <textarea className="input" rows={3} autoFocus placeholder="Copie a passagem que marcou você…" aria-label="Texto da frase" value={texto} onChange={e => setTexto(e.target.value)} />
                <div style={{ display: "flex", gap: 8, marginTop: 8, justifyContent: "flex-end" }}>
                  <button className="btn btn-sm" onClick={() => { setFraseAberta(false); setTexto(""); }}>Cancelar</button>
                  <button className="btn btn-sm btn-primary" disabled={!texto.trim()} onClick={guardarFrase}>Guardar frase</button>
                </div>
              </div>
            )}
          {!clube && <button className="btn btn-sm" onClick={concluir}><Check size={14} /> Terminei o livro</button>}
        </div>
      </div>
    </div>
  );
}
