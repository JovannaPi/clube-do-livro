"use client";

import { useMemo, useState } from "react";
import { Plus, BookOpen } from "lucide-react";
import Rabiscos from "./Rabiscos";
import type { Frase, Livro, Meta } from "@/lib/types";
import { corDoLivro } from "@/lib/theme";
import { anoConclusao, fmtNota, saudacao, unidade, previsaoTermino, ultimaLeitura } from "@/lib/utils";
import { useContagem, useTilt } from "@/lib/hooks";
import Capa from "./Capa";
import ProgressoControle from "./ProgressoControle";
import { Desafios, Lembretes } from "./Desafios";

type Props = { livros: Livro[]; frases: Frase[]; meta: Meta; onAbrir: (id: string) => void; onNovo: () => void; onIr: (aba: "estante" | "frases" | "stats") => void; onLer: (id: string) => void };

export default function Inicio({ livros, frases, meta, onAbrir, onNovo, onIr, onLer }: Props) {
  const lendo = useMemo(() => livros.filter(l => l.status === "lendo").sort((a, b) => ultimaLeitura(b).localeCompare(ultimaLeitura(a))), [livros]); // o lido por último vem primeiro
  const fila = useMemo(() => livros.filter(l => l.status === "quero_ler"), [livros]);
  const recentes = useMemo(() => livros.filter(l => l.status === "lido").sort((a, b) => (b.dataFim ?? "").localeCompare(a.dataFim ?? "")).slice(0, 8), [livros]);
  const lidosAno = livros.filter(l => l.status === "lido" && !l.foraDoDesafio && anoConclusao(l) === meta.ano).length;
  const pctMeta = Math.min(100, Math.round((lidosAno / (meta.meta || 1)) * 100));
  const frase = useMemo(() => (frases.length ? frases[Math.floor(Math.random() * frases.length)] : null), [frases.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // até 3 frases salvas, sorteadas, para as laterais da tela larga (as mais curtas ficam melhor)
  const lateral = useMemo(() => [...frases].filter(f => f.texto.length <= 140).sort(() => Math.random() - 0.5).slice(0, 3), [frases.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const [idx, setIdx] = useState(0);
  const atual = lendo[Math.min(idx, Math.max(lendo.length - 1, 0))];
  const tilt = useTilt(10);
  const nLidosAno = useContagem(lidosAno);

  const R = 46, C = 2 * Math.PI * R;

  return (
    <div>
      <Rabiscos frases={lateral} />
      <Lembretes livros={livros} meta={meta} onAbrir={onAbrir} />
      <section className="hero">
        <div>
          <div className="eyebrow reveal">{saudacao()} · {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div>
          <h1 className="h1 reveal" style={{ "--i": 1, marginTop: 14 } as React.CSSProperties}>
            {atual ? <>Continue <em style={{ color: "var(--accent)" }}>{atual.titulo}</em></> : livros.length ? <>O que vamos ler a seguir?</> : <>Sua estante começa aqui.</>}
          </h1>

          {atual ? (
            <div className="reveal" style={{ "--i": 2, marginTop: 22, maxWidth: 440 } as React.CSSProperties}>
              <p className="muted" style={{ margin: "0 0 18px", fontSize: 15 }}>
                {atual.autor}{atual.serie ? ` · ${atual.serie}${atual.volume ? ` vol. ${atual.volume}` : ""}` : ""}
              </p>
              {atual.paginas ? <ProgressoControle livro={atual} compacto /> : <span className="tag">Em andamento</span>}
              {(() => {
                const p = previsaoTermino(atual);
                return p ? <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>No seu ritmo dos últimos 14 dias, termina em ~{p.dias} {p.dias === 1 ? "dia" : "dias"} ({p.data.toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}).</p> : null;
              })()}
              <div style={{ display: "flex", gap: 10, marginTop: 20, flexWrap: "wrap" }}>
                <button className="btn btn-primary" onClick={() => onLer(atual.id)}><BookOpen size={16} /> Ler agora</button>
                <button className="btn" onClick={() => onAbrir(atual.id)}>Abrir diário</button>
                <button className="btn" onClick={onNovo}><Plus size={16} /> Novo título</button>
              </div>
            </div>
          ) : (
            <div className="reveal" style={{ "--i": 2, marginTop: 22 } as React.CSSProperties}>
              <p className="muted" style={{ maxWidth: 420, fontSize: 15 }}>
                {livros.length ? "Nenhum livro em andamento. Escolha um da fila e comece." : "Toda biblioteca começa com uma primeira lombada. Que história vai inaugurar a sua?"}
              </p>
            </div>
          )}
        </div>

        <div>
          {atual && (
            <div className="hero-stage" style={{ "--halo": corDoLivro(atual.titulo, atual.genero) } as React.CSSProperties}>
              <div key={atual.id} className="hero-cover tilt reveal" {...tilt}>
                <button className="capa-item" onClick={() => onAbrir(atual.id)} aria-label={`Abrir ${atual.titulo}`}><Capa livro={atual} /></button>
              </div>
            </div>
          )}
          {lendo.length > 1 && (
            <div className="stack-dots" style={{ justifyContent: "center" }} role="group" aria-label="Livros em andamento">
              {lendo.map((l, i) => <button key={l.id} aria-label={l.titulo} aria-current={i === idx} onClick={() => setIdx(i)} />)}
            </div>
          )}
        </div>
      </section>

      <section className="section reveal" style={{ "--i": 3 } as React.CSSProperties}>
        <div className="stat-row">
          <button className="card stat" onClick={() => onIr("stats")} style={{ textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 16, color: "inherit" }} aria-label="Ver estatísticas e meta">
            <svg width="84" height="84" viewBox="0 0 108 108" className="donut" aria-hidden>
              <circle className="bg" cx="54" cy="54" r={R} strokeWidth="9" />
              <circle className="hl" cx="54" cy="54" r={R} strokeWidth="14" strokeDasharray={C} strokeDashoffset={C * (1 - pctMeta / 100)} />
              <circle className="fg" cx="54" cy="54" r={R} strokeWidth="9" strokeDasharray={C} strokeDashoffset={C * (1 - pctMeta / 100)} />
            </svg>
            <div><div className="n">{nLidosAno}<span className="muted" style={{ fontSize: 20 }}>/{meta.meta}</span></div><div className="l">Meta de {meta.ano} · {pctMeta}%</div></div>
          </button>
          {[
            { n: lendo.length, l: "Lendo agora", i: "livro-aberto" },
            { n: fila.length, l: "Na fila de leitura", i: "marcador" },
            { n: livros.filter(l => l.status === "lido").length, l: "Já lidos", i: "ampulheta" },
          ].map(s => <div key={s.l} className="card stat com-icone"><img className="stat-icone" src={`/ilustracoes/${s.i}.webp`} alt="" width={56} height={56} loading="lazy" decoding="async" /><div><div className="n">{s.n}</div><div className="l">{s.l}</div></div></div>)}
        </div>
      </section>

      <Desafios livros={livros} meta={meta} />

      {lendo.length > 1 && (
        <section className="section">
          <div className="section-head"><h2 className="h2">Em andamento</h2></div>
          <div className="grid-capas" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
            {lendo.map((l, i) => (
              <button key={l.id} className="card reveal" style={{ "--i": i, display: "flex", gap: 14, padding: 14, cursor: "pointer", textAlign: "left", color: "inherit" } as React.CSSProperties} onClick={() => onAbrir(l.id)}>
                <Capa livro={l} className="cover-sm" /><div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 650, fontSize: 15, lineHeight: 1.25 }}>{l.titulo}</div>
                  <div className="muted" style={{ fontSize: 12, margin: "4px 0 12px" }}>{l.autor}</div>
                  {l.paginas ? <><div className="progress-line"><i style={{ width: `${Math.min(100, Math.round(((l.paginasLidas ?? 0) / l.paginas) * 100))}%` }} /></div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{l.paginasLidas ?? 0} / {l.paginas} {unidade(l)}</div></> : null}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {frase && (
        <section className="section">
          <div className="quote-hero reveal">
            <div className="q">{frase.texto}</div>
            <div className="muted" style={{ marginTop: 12, fontSize: 13, fontWeight: 600 }}>— {[frase.livro, frase.autor].filter(Boolean).join(", ")}</div>
            <button className="btn btn-sm" style={{ marginTop: 14 }} onClick={() => onIr("frases")}>Ver todas as frases</button>
          </div>
        </section>
      )}

      {fila.length > 0 && (
        <section className="section">
          <div className="section-head"><h2 className="h2">Na fila</h2><button className="btn btn-sm" onClick={() => onIr("estante")}>Ver estante</button></div>
          <div className="hscroll">
            {fila.slice(0, 12).map(l => (
              <button key={l.id} className="capa-item" onClick={() => onAbrir(l.id)} aria-label={l.titulo}><Capa livro={l} /></button>
            ))}
          </div>
        </section>
      )}

      {recentes.length > 0 && (
        <section className="section" style={{ marginTop: 16 }}>
          <div className="section-head"><h2 className="h2">Concluídos recentemente</h2></div>
          <div className="hscroll">
            {recentes.map(l => (
              <button key={l.id} className="capa-item" onClick={() => onAbrir(l.id)} aria-label={l.titulo}>
                <Capa livro={l}>{l.nota ? <span className="capa-badge" style={{ color: "var(--brass)", fontSize: 11, fontWeight: 800 }}>{fmtNota(l.nota)}</span> : null}</Capa>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
