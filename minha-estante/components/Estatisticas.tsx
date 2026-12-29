"use client";

import Conquistas from "./Conquistas";
import { estadoDoJogo } from "@/lib/jogo";
import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { Frase, Livro, Meta } from "@/lib/types";
import { corDoLivro } from "@/lib/theme";
import { anoConclusao, diasDeLeitura, fmtHoras, fmtNota, horasDoAno, isoLocal, MESES, resumoHumor, RITMOS } from "@/lib/utils";
import { useContagem } from "@/lib/hooks";
import { salvarMeta } from "@/lib/store";
import { Divisor } from "./Ilustracoes";
import EstanteDoAno from "./EstanteDoAno";
import Retrospectiva from "./Retrospectiva";

export default function Estatisticas({ livros, frases = [], meta, onAbrir = () => {} }: { livros: Livro[]; frases?: Frase[]; meta: Meta; onAbrir?: (id: string) => void }) {
  const [retro, setRetro] = useState(false);
  const anos = useMemo(() => {
    const s = new Set<number>([meta.ano, new Date().getFullYear()]);
    livros.forEach(l => { if (l.status === "lido") { const a = anoConclusao(l); if (a) s.add(a); } });
    return [...s].sort((a, b) => b - a);
  }, [livros, meta.ano]);
  const [ano, setAno] = useState(meta.ano);

  const horas = useMemo(() => horasDoAno(livros, ano), [livros, ano]);
  const d = useMemo(() => {
    const lidos = livros.filter(l => l.status === "lido" && anoConclusao(l) === ano);
    const porMes = Array.from({ length: 12 }, () => 0);
    lidos.forEach(l => { const ref = l.dataFim || l.criadoEm; if (ref) porMes[Number(ref.slice(5, 7)) - 1]++; });
    const cont = (f: (l: Livro) => string | undefined) => {
      const m = new Map<string, number>();
      lidos.forEach(l => { const k = f(l); if (k) m.set(k, (m.get(k) ?? 0) + 1); });
      return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    };
    const notas = lidos.filter(l => l.nota);
    const dist = Array.from({ length: 10 }, (_, i) => notas.filter(l => Math.round(l.nota ?? 0) === i + 1).length);
    const tempos = lidos.map(l => diasDeLeitura(l.dataInicio, l.dataFim)).filter((n): n is number => n != null);
    const paginas = lidos.filter(l => l.tipoProgresso !== "capitulos").reduce((s, l) => s + (l.paginas ?? 0), 0);
    const melhor = [...notas].sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0))[0];
    const abandonados = livros.filter(l => l.status === "abandonado" && Number((l.abandonadoEm || l.criadoEm || "").slice(0, 4)) === ano).length;
    const releituras = livros.reduce((s, l) => s + (l.releituras ?? []).filter(x => x.startsWith(String(ano))).length, 0);
    const humor = resumoHumor(lidos);
    return {
      abandonados, releituras, humor,
      lidos, porMes, generos: cont(l => l.genero), autores: cont(l => l.autor), dist, paginas, melhor,
      media: notas.length ? (notas.reduce((s, l) => s + (l.nota ?? 0), 0) / notas.length).toFixed(1).replace(".", ",") : "—",
      diasMedio: tempos.length ? Math.round(tempos.reduce((s, n) => s + n, 0) / tempos.length) : null,
    };
  }, [livros, ano]);

  const jogo = useMemo(() => estadoDoJogo(livros, frases, meta), [livros, frases, meta]);
  const heat = useMemo(() => {
    const por = new Map<string, number>(), min = new Map<string, number>();
    livros.forEach(l => l.registros?.forEach(r => { por.set(r.data, (por.get(r.data) ?? 0) + r.paginas); min.set(r.data, (min.get(r.data) ?? 0) + (r.minutos ?? 0)); }));
    const fim = new Date(); const dias: { data: string; n: number; min: number }[] = [];
    const inicio = new Date(fim); inicio.setDate(inicio.getDate() - 19 * 7 - inicio.getDay()); // 20 semanas, começando no domingo
    for (const dt = new Date(inicio); dt <= fim; dt.setDate(dt.getDate() + 1)) {
      const k = isoLocal(dt);
      dias.push({ data: k, n: por.get(k) ?? 0, min: min.get(k) ?? 0 });
    }
    const max = Math.max(1, ...dias.map(x => x.n));
    return { dias, max, total: [...por.values()].reduce((s, n) => s + n, 0), ativos: new Set([...por].filter(([, n]) => n > 0).map(([k]) => k).concat([...min].filter(([, n]) => n > 0).map(([k]) => k))).size };
  }, [livros]);

  const metaAno = ano === meta.ano ? meta.meta : null;
  const pct = metaAno ? Math.min(100, Math.round((d.lidos.length / metaAno) * 100)) : 0;
  const nLidos = useContagem(d.lidos.length);
  const R = 70, C = 2 * Math.PI * R;
  const maxMes = Math.max(1, ...d.porMes);
  const maxDist = Math.max(1, ...d.dist);
  const ajustar = (n: number) => salvarMeta({ ...meta, meta: Math.max(1, meta.meta + n) });

  return (
    <div>
      <div className="section-head" style={{ alignItems: "flex-end", marginBottom: 22 }}>
        <div><div className="eyebrow">Seu ano em livros</div><h1 className="h1" style={{ marginTop: 8 }}>Estatísticas</h1><Divisor /></div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
          <button className="btn" onClick={() => setRetro(true)}>Retrospectiva {ano}</button>
          <select className="input" aria-label="Ano" style={{ width: "auto", borderRadius: 999 }} value={ano} onChange={e => setAno(Number(e.target.value))}>
            {anos.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
      </div>
      {retro && <Retrospectiva livros={livros} frases={frases} ano={ano} onFechar={() => setRetro(false)} onAbrir={onAbrir} />}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 18 }}>
        <section className="card reveal meta-card" style={{ padding: 28, display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
          <div className="meta-anel" style={{ position: "relative", width: 160, height: 160 }}>
            <svg width="160" height="160" viewBox="0 0 160 160" className="donut" aria-hidden>
              <circle className="bg" cx="80" cy="80" r={R} strokeWidth="12" />
              <circle className="hl" cx="80" cy="80" r={R} strokeWidth="18" strokeDasharray={C} strokeDashoffset={C * (1 - (metaAno ? pct / 100 : 0))} />
              <circle className="fg" cx="80" cy="80" r={R} strokeWidth="12" strokeDasharray={C} strokeDashoffset={C * (1 - (metaAno ? pct / 100 : 0))} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>
              <div><div className="display" style={{ fontSize: 44, lineHeight: 1 }}>{nLidos}</div><div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>{metaAno ? `de ${metaAno}` : "livros"}</div></div>
            </div>
          </div>
          <div className="meta-texto" style={{ flex: 1, minWidth: 180 }}>
            <div className="eyebrow">Meta de {ano}</div>
            {metaAno ? (
              <>
                <div className="display" style={{ fontSize: 22, margin: "8px 0 12px" }}>
                  {pct >= 100 ? "Meta batida! 🎉" : `Faltam ${Math.max(metaAno - d.lidos.length, 0)} ${metaAno - d.lidos.length === 1 ? "livro" : "livros"}`}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <button className="icon-btn" onClick={() => ajustar(-1)} aria-label="Diminuir meta"><Minus size={16} /></button>
                  <strong style={{ minWidth: 70, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{meta.meta} livros</strong>
                  <button className="icon-btn" onClick={() => ajustar(1)} aria-label="Aumentar meta"><Plus size={16} /></button>
                </div>
              </>
            ) : <p className="muted" style={{ fontSize: 14 }}>A meta é definida para {meta.ano}. Veja esse ano para ajustá-la.</p>}
          </div>
        </section>

        <section className="card reveal" style={{ "--i": 1, padding: 28, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 } as React.CSSProperties}>
          {[
            [String(d.lidos.length), "Livros lidos"], [d.paginas ? d.paginas.toLocaleString("pt-BR") : "—", "Páginas lidas"],
            [d.media, "Nota média"], [d.diasMedio ? `${d.diasMedio} d` : "—", "Tempo médio por livro"],
            [String(d.abandonados), "Abandonados"], [String(d.releituras), "Releituras"],
          ].map(([n, l]) => <div key={l}><div className="display" style={{ fontSize: 34, lineHeight: 1 }}>{n}</div><div className="muted" style={{ fontSize: 12, fontWeight: 600, marginTop: 8 }}>{l}</div></div>)}
        </section>
      </div>

      <div style={{ marginTop: 18 }}><Conquistas nivel={jogo.nivel} conquistas={jogo.conquistas} /></div>

      <section className="card reveal" style={{ "--i": 2, padding: 28, marginTop: 18 } as React.CSSProperties} aria-label="Horas lidas">
        <div className="section-head"><h2 className="h2">Horas lidas</h2><span className="muted" style={{ fontSize: 13 }}>{ano}</span></div>
        {horas.total === 0 ? (
          <p className="muted" style={{ fontSize: 14 }}>Ainda sem tempo registrado em {ano}. Use “Ler agora” e o cronômetro para contar suas horas.</p>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18, marginBottom: 20 }}>
              {[[fmtHoras(horas.total), "No ano"], [fmtHoras(horas.porMes[new Date().getMonth()]), "Neste mês"], [`${horas.mediaDia} min`, `Por dia lido (${horas.dias} dias)`]].map(([n, l]) =>
                <div key={l}><div className="display" style={{ fontSize: 28, lineHeight: 1 }}>{n}</div><div className="muted" style={{ fontSize: 12, fontWeight: 600, marginTop: 8 }}>{l}</div></div>)}
            </div>
            <div className="bars" aria-label="Minutos por mês" style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 6, alignItems: "end", height: 70 }}>
              {horas.porMes.map((m, i) => <div key={i} title={`${MESES[i]}: ${fmtHoras(m)}`} style={{ height: `${Math.max(m ? 8 : 2, (m / Math.max(...horas.porMes)) * 100)}%`, background: "var(--rose)", borderRadius: 3, opacity: m ? 1 : 0.25 }} />)}
            </div>
            <div className="eyebrow" style={{ margin: "18px 0 8px" }}>Livros em que mais li</div>
            <ol style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6, fontSize: 14 }}>
              {horas.porLivro.map(({ livro, min }) => <li key={livro.id}><button className="chip" onClick={() => onAbrir(livro.id)}>{livro.titulo}</button> <span className="muted">{fmtHoras(min)}</span></li>)}
            </ol>
          </>
        )}
      </section>

      <section className="card reveal" style={{ "--i": 2, padding: 28, marginTop: 18 } as React.CSSProperties}>
        <EstanteDoAno livros={livros} ano={ano} onAbrir={onAbrir} />
      </section>

      <section className="card reveal" style={{ "--i": 2, padding: 28, marginTop: 18 } as React.CSSProperties}>
        <div className="section-head"><h2 className="h2">Livros concluídos por mês</h2><span className="muted" style={{ fontSize: 13 }}>{ano}</span></div>
        <div className="bars" key={ano}>
          {d.porMes.map((n, i) => (
            <div className="bar-col" key={i}>
              <span className="v">{n || ""}</span>
              <div className={`bar ${n ? "" : "zero"}`} style={{ height: `${(n / maxMes) * 100}%`, "--i": i } as React.CSSProperties} title={`${MESES[i]}: ${n}`} />
              <span className="m">{MESES[i]}</span>
            </div>
          ))}
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 18, marginTop: 18 }}>
        <section className="card" style={{ padding: 28 }}>
          <h2 className="h2" style={{ marginBottom: 18 }}>Gêneros</h2>
          {d.generos.length ? <div style={{ display: "grid", gap: 12 }}>{d.generos.map(([g, n], i) => (
            <div className="hbar" key={g}><span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={g}>{g}</span>
              <div className="track"><i style={{ width: `${(n / d.generos[0][1]) * 100}%`, background: corDoLivro(g, g), "--i": i } as React.CSSProperties} /></div><b>{n}</b></div>
          ))}</div> : <p className="muted" style={{ fontSize: 14 }}>Assim que você terminar sua primeira leitura, seu mapa de gêneros ganha cor aqui.</p>}
        </section>

        <section className="card" style={{ padding: 28 }}>
          <h2 className="h2" style={{ marginBottom: 18 }}>Autores mais lidos</h2>
          {d.autores.length ? <div style={{ display: "grid", gap: 12 }}>{d.autores.map(([g, n], i) => (
            <div className="hbar" key={g}><span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={g}>{g}</span>
              <div className="track"><i style={{ width: `${(n / d.autores[0][1]) * 100}%`, background: "var(--brass)", "--i": i } as React.CSSProperties} /></div><b>{n}</b></div>
          ))}</div> : <p className="muted" style={{ fontSize: 14 }}>Este ano ainda não tem lombadas. A primeira página está esperando por você.</p>}
        </section>

        <section className="card" style={{ padding: 28 }}>
          <h2 className="h2" style={{ marginBottom: 6 }}>Suas notas</h2>
          {d.melhor && <p className="muted" style={{ fontSize: 13, margin: "0 0 14px" }}>Melhor do ano: <strong style={{ color: "var(--ink)" }}>{d.melhor.titulo}</strong> ({fmtNota(d.melhor.nota!)}/10)</p>}
          <div className="bars" style={{ gridTemplateColumns: "repeat(10, 1fr)", height: 110 }} key={`n${ano}`}>
            {d.dist.map((n, i) => (
              <div className="bar-col" key={i}><span className="v">{n || ""}</span>
                <div className={`bar ${n ? "" : "zero"}`} style={{ height: `${(n / maxDist) * 100}%`, "--i": i } as React.CSSProperties} /><span className="m">{i + 1}</span></div>
            ))}
          </div>
        </section>
      </div>

      <section className="card reveal" style={{ padding: 28, marginTop: 18 }} aria-label="Humor e ritmo">
        <div className="section-head"><h2 className="h2">Humor e ritmo</h2><span className="muted" style={{ fontSize: 13 }}>{ano}</span></div>
        {d.humor.climas.length || d.humor.ritmos.length ? (
          <>
            <p style={{ fontSize: 17, fontFamily: "var(--font-hand)", margin: "0 0 16px" }}>
              Você lê mais livros <b>{(d.humor.climas[0]?.[0] ?? "").toLowerCase() || "variados"}</b>{d.humor.ritmos[0] ? <>, em ritmo <b>{RITMOS.find(r => r.id === d.humor.ritmos[0][0])?.nome.toLowerCase()}</b></> : null}.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
              <div style={{ display: "grid", gap: 10 }}>{d.humor.climas.slice(0, 5).map(([c, n], i) => (
                <div className="hbar" key={c}><span style={{ fontWeight: 600 }}>{c}</span><div className="track"><i style={{ width: `${(n / d.humor.climas[0][1]) * 100}%`, background: "var(--rose)", "--i": i } as React.CSSProperties} /></div><b>{n}</b></div>
              ))}</div>
              <div style={{ display: "grid", gap: 10 }}>{d.humor.ritmos.map(([r, n], i) => (
                <div className="hbar" key={r}><span style={{ fontWeight: 600 }}>{RITMOS.find(x => x.id === r)?.nome ?? r}</span><div className="track"><i style={{ width: `${(n / d.humor.ritmos[0][1]) * 100}%`, background: "var(--brass)", "--i": i } as React.CSSProperties} /></div><b>{n}</b></div>
              ))}</div>
            </div>
          </>
        ) : <p className="muted" style={{ fontSize: 14, margin: 0 }}>Ao terminar um livro, marque como foi a leitura (leve, tenso, emocionante, lento, rápido…). Aqui aparece o seu jeito de ler.</p>}
      </section>

      <section className="card" style={{ padding: 28, marginTop: 18 }}>
        <div className="section-head"><h2 className="h2">Calendário de leitura</h2><span className="muted" style={{ fontSize: 13 }}>últimas 20 semanas</span></div>
        <div className="heat" role="img" aria-label={`Leitura registrada em ${heat.ativos} ${heat.ativos === 1 ? "dia" : "dias"}, ${heat.total} páginas no total`}>
          {heat.dias.map(x => <i key={x.data} data-l={x.n ? Math.min(4, Math.ceil((x.n / heat.max) * 4)) : x.min ? 1 : 0} title={`${x.data.split("-").reverse().join("/")}: ${x.n || !x.min ? `${x.n} ${x.n === 1 ? "pág." : "págs."}` : `${x.min} min`}`} />)}
        </div>
        <p className="muted" style={{ fontSize: 13, margin: "14px 0 0" }}>
          {heat.total ? `${heat.ativos} ${heat.ativos === 1 ? "dia" : "dias"} com leitura registrada · ${heat.total.toLocaleString("pt-BR")} páginas/capítulos.` : "O calendário se preenche conforme você atualiza o progresso dos livros que está lendo."}
        </p>
      </section>
    </div>
  );
}
