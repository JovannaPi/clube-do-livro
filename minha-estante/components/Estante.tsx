"use client";

import { useMemo, useState } from "react";
import { Dices, Search, Plus, LayoutGrid, List, Library, Heart, X, Check, BookX } from "lucide-react";
import type { Colecao, Livro, Status } from "@/lib/types";
import { corDoLivro, hash } from "@/lib/theme";
import { fmtNota, normalizar } from "@/lib/utils";
import { useLargura } from "@/lib/hooks";
import { Carimbo } from "./Carimbo";
import { useCorDaCapa } from "@/lib/corCapa";
import { SeloDeCapa, useSelosPorLivro } from "./SelosDoLivro";
import Capa from "./Capa";
import { Divisor, Gato } from "./Ilustracoes";
import Sorteio from "./Sorteio";
import CompletarDados from "./CompletarDados";

type Filtro = "todos" | "favoritos" | Status;
type Ordem = "titulo" | "recentes" | "nota";
type Visao = "capas" | "lombadas" | "lista";

const FILTROS: { id: Filtro; label: string }[] = [
  { id: "todos", label: "Tudo" },
  { id: "lendo", label: "Lendo" },
  { id: "quero_ler", label: "Quero ler" },
  { id: "lido", label: "Lidos" },
  { id: "abandonado", label: "Abandonados" },
  { id: "favoritos", label: "Favoritos" },
];
const STATUS_LABEL: Record<Status, string> = { lendo: "Lendo", quero_ler: "Quero ler", lido: "Lido", abandonado: "Abandonado" };

/** Uma lombada: a cor vem da capa (imagem) ou, sem imagem, do tema do livro. */
function Lombada({ l, i, largura, altura, fonte, onAbrir }: { l: Livro; i: number; largura: number; altura: number; fonte: string; onAbrir: (id: string) => void }) {
  const daCapa = useCorDaCapa(l.capaUrl);
  const cor = daCapa ?? corDoLivro(l.titulo, l.genero);
  return (
    <span className="spine-wrap reveal" style={{ "--i": i } as React.CSSProperties}>
      <span className="spine-tip">{l.titulo}</span>
      <button className={`spine sp-${fonte}`} aria-label={l.titulo} data-cor-capa={daCapa ? "sim" : "tema"} onClick={() => onAbrir(l.id)}
        style={{ width: largura, height: altura, background: `linear-gradient(90deg, ${cor}, color-mix(in srgb, ${cor} 70%, #000))` }}>
        {l.favorito && <span className="spine-fav">💜</span>}
        <span className="spine-title">{l.titulo}</span>
      </button>
    </span>
  );
}

export default function Estante({ livros, colecoes, onAbrir, onNovo }: { livros: Livro[]; colecoes: Colecao[]; onAbrir: (id: string) => void; onNovo: () => void }) {
  const [sorteio, setSorteio] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [ordem, setOrdem] = useState<Ordem>("titulo");
  const [busca, setBusca] = useState("");
  const [visao, setVisao] = useState<Visao>("lombadas");
  const selosPorLivro = useSelosPorLivro(livros);
  const [genero, setGenero] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [serie, setSerie] = useState<string | null>(null);
  const [colecao, setColecao] = useState<string | null>(null);
  const [verFacetas, setVerFacetas] = useState(false);

  const contagem = useMemo(() => ({
    todos: livros.length, favoritos: livros.filter(l => l.favorito).length,
    lendo: livros.filter(l => l.status === "lendo").length, quero_ler: livros.filter(l => l.status === "quero_ler").length, lido: livros.filter(l => l.status === "lido").length, abandonado: livros.filter(l => l.status === "abandonado").length,
  }), [livros]);

  const contColecoes = useMemo(() => colecoes.map(c => [c.id, c.nome, livros.filter(l => l.colecoes?.includes(c.id)).length] as const).filter(x => x[2] > 0), [colecoes, livros]);

  const facetas = useMemo(() => {
    const cont = (f: (l: Livro) => string[]) => {
      const m = new Map<string, number>();
      livros.forEach(l => f(l).forEach(k => m.set(k, (m.get(k) ?? 0) + 1)));
      return [...m.entries()].sort((a, b) => b[1] - a[1]);
    };
    return { generos: cont(l => (l.genero ? [l.genero] : [])), tags: cont(l => l.tags ?? []), series: cont(l => (l.serie ? [l.serie] : [])).filter(([, n]) => n > 1) };
  }, [livros]);

  const visiveis = useMemo(() => {
    const q = normalizar(busca);
    const cmp: Record<Ordem, (a: Livro, b: Livro) => number> = {
      titulo: (a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"),
      recentes: (a, b) => (b.criadoEm ?? "").localeCompare(a.criadoEm ?? ""),
      nota: (a, b) => (b.nota ?? 0) - (a.nota ?? 0),
    };
    return livros
      .filter(l => (filtro === "todos" ? true : filtro === "favoritos" ? l.favorito : l.status === filtro))
      .filter(l => !genero || l.genero === genero)
      .filter(l => !tag || l.tags?.includes(tag))
      .filter(l => !serie || l.serie === serie)
      .filter(l => !colecao || l.colecoes?.includes(colecao))
      .filter(l => !q || [l.titulo, l.autor, l.serie, l.genero, ...(l.tags ?? [])].some(c => normalizar(c).includes(q)))
      .sort((a, b) => cmp[ordem](a, b) || a.titulo.localeCompare(b.titulo, "pt-BR"));
  }, [livros, filtro, busca, ordem, genero, tag, serie, colecao]);

  const nomeColecao = colecoes.find(c => c.id === colecao)?.nome;
  const filtrosAtivos = [colecao && nomeColecao && ["Coleção", nomeColecao, () => setColecao(null)], genero && ["Gênero", genero, () => setGenero(null)], tag && ["Tag", tag, () => setTag(null)], serie && ["Série", serie, () => setSerie(null)]].filter(Boolean) as [string, string, () => void][];

  return (
    <div>
      <div className="section-head estante-cab" style={{ alignItems: "flex-end", marginBottom: 22 }}>
        <div>
          <div className="eyebrow">Biblioteca</div>
          <h1 className="h1" style={{ marginTop: 8 }}>Minha estante</h1><Divisor />
        </div>
        <div className="estante-acoes" style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <CompletarDados livros={livros} />
          {livros.some(l => l.status === "quero_ler") && <button className="btn" onClick={() => setSorteio(true)}><Dices size={16} /> Me surpreenda</button>}
          <button className="btn btn-primary" onClick={onNovo}><Plus size={16} /> Novo título</button>
        </div>
      </div>
      {sorteio && <Sorteio livros={livros} colecoes={colecoes} onAbrir={onAbrir} onFechar={() => setSorteio(false)} />}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <label style={{ position: "relative", flex: "1 1 240px", minWidth: 0 }}>
          <Search size={16} style={{ position: "absolute", left: 14, top: 14, color: "var(--ink-soft)" }} />
          <input className="input" style={{ paddingLeft: 40, borderRadius: 999 }} type="search" aria-label="Buscar" placeholder="Buscar título, autor, série, gênero ou tag…" value={busca} onChange={e => setBusca(e.target.value)} />
        </label>
        <select className="input" aria-label="Ordenar" style={{ width: "auto", borderRadius: 999 }} value={ordem} onChange={e => setOrdem(e.target.value as Ordem)}>
          <option value="titulo">A–Z</option><option value="recentes">Mais recentes</option><option value="nota">Maior nota</option>
        </select>
        <div role="group" aria-label="Visualização" style={{ display: "flex", gap: 4, padding: 4, border: "1px solid var(--line)", borderRadius: 999, background: "var(--paper)" }}>
          {([["capas", LayoutGrid, "Capas"], ["lombadas", Library, "Lombadas"], ["lista", List, "Lista"]] as const).map(([v, Icon, nome]) => (
            <button key={v} className="icon-btn" style={{ width: 34, height: 34, border: 0, background: visao === v ? "var(--accent)" : "transparent", color: visao === v ? "var(--accent-ink)" : "var(--ink-soft)" }}
              aria-label={nome} title={nome} aria-pressed={visao === v} onClick={() => setVisao(v)}><Icon size={16} /></button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "16px 0 6px" }}>
        {FILTROS.map(f => (
          <button key={f.id} className="chip" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>
            {f.id === "favoritos" && <Heart size={13} />}{f.label} <span className="chip-count">{contagem[f.id]}</span>
          </button>
        ))}
      </div>

      {(facetas.generos.length > 0 || facetas.tags.length > 0 || facetas.series.length > 0 || contColecoes.length > 0) && (
        <details style={{ margin: "8px 0 4px" }} open={verFacetas} onToggle={e => setVerFacetas(e.currentTarget.open)}>
          <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 700, color: "var(--ink-soft)" }}>Gêneros, séries, tags e coleções</summary>
          <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
            {contColecoes.length > 0 && (
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span className="eyebrow" style={{ width: 52, flex: "none" }}>Coleção</span>
                {contColecoes.map(([id, nome, n]) => <button key={id} className="chip" aria-pressed={colecao === id} onClick={() => setColecao(colecao === id ? null : id)}>{nome} <span className="chip-count">{n}</span></button>)}
              </div>
            )}
            {([["Gênero", facetas.generos, genero, setGenero], ["Série", facetas.series, serie, setSerie], ["Tag", facetas.tags, tag, setTag]] as const).map(([nome, itens, sel, set]) => itens.length > 0 && (
              <div key={nome} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span className="eyebrow" style={{ width: 52, flex: "none" }}>{nome}</span>
                {itens.map(([k, n]) => <button key={k} className="chip" aria-pressed={sel === k} onClick={() => set(sel === k ? null : k)}>{k} <span className="chip-count">{n}</span></button>)}
              </div>
            ))}
          </div>
        </details>
      )}

      {filtrosAtivos.length > 0 && (
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          {filtrosAtivos.map(([n, v, limpar]) => <button key={n} className="tag" style={{ border: 0, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }} onClick={limpar} aria-label={`Remover filtro ${n}: ${v}`}>{n}: {v} <X size={11} /></button>)}
        </div>
      )}

      <div key={`${visao}-${filtro}-${genero}-${tag}-${serie}-${colecao}`} className="view-enter" style={{ marginTop: 28 }}>
        {livros.length === 0 ? (
          <EstanteVazia onNovo={onNovo} />
        ) : visiveis.length === 0 ? (
          <Vazio titulo="Nada por aqui" texto="Nenhum título combina com a busca ou os filtros." acao={<button className="btn" onClick={() => { setBusca(""); setFiltro("todos"); setGenero(null); setTag(null); setSerie(null); setColecao(null); }}>Limpar filtros</button>} />
        ) : visao === "capas" ? (
          <div className="grid-capas">
            {visiveis.map((l, i) => (
              <button key={l.id} className="capa-item reveal" style={{ "--i": i } as React.CSSProperties} onClick={() => onAbrir(l.id)} aria-label={l.titulo}>
                <Capa livro={l}>
                  {l.favorito && <span className="capa-badge" aria-label="Favorito"><Heart size={13} fill="currentColor" /></span>}
                  {l.status !== "lido" && l.favorito && <span className="carimbo" aria-hidden><Carimbo s={{ curto: "FAVORITO", cor: "#d9577a", Icone: Heart, forma: "anel", data: "fav" }} tamanho={100} forte /></span>}
                  {l.status === "abandonado" && <span className="carimbo" aria-hidden><Carimbo s={{ curto: "ABANDONADO", cor: "#5f6f8f", Icone: BookX, forma: "postal", data: "x" }} tamanho={100} semData forte /></span>}
                  {l.status === "lido" && <SeloDeCapa selos={selosPorLivro.get(l.id) ?? []} />}
                  {l.status === "lido" && <span className="carimbo" aria-hidden><Carimbo s={{ curto: "LIDO", cor: "#c0392b", Icone: Check, forma: "festonado", data: l.dataFim || "lido" }} tamanho={100} semData forte /></span>}
                  {l.status === "lendo" && <span className="marcador" aria-hidden>{l.paginas ? `${Math.min(100, Math.round(((l.paginasLidas ?? 0) / l.paginas) * 100))}%` : ""}</span>}
                  {l.status === "lendo" && l.paginas ? <span className="mini-progress"><i style={{ width: `${Math.min(100, ((l.paginasLidas ?? 0) / l.paginas) * 100)}%` }} /></span> : null}
                </Capa>
                <span className="capa-meta" style={{ display: "block" }}>
                  <span className="t" style={{ display: "block" }}>{l.titulo}</span>
                  <span className="a" style={{ display: "block" }}>{l.status === "lido" && l.nota ? `★ ${fmtNota(l.nota)}/10 · ` : ""}{l.autor || STATUS_LABEL[l.status]}</span>
                </span>
              </button>
            ))}
          </div>
        ) : visao === "lombadas" ? (
          <Prateleira livros={visiveis} onAbrir={onAbrir} />
        ) : (
          <div className="lista">
            {visiveis.map((l, i) => (
              <button key={l.id} className="lista-item reveal" style={{ "--i": i } as React.CSSProperties} onClick={() => onAbrir(l.id)}>
                <Capa livro={l} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontWeight: 650, fontSize: 16 }}>{l.titulo}{l.favorito ? " 💜" : ""}</span>
                  <span className="muted" style={{ display: "block", fontSize: 13, margin: "2px 0 8px" }}>{[l.autor, l.serie && `${l.serie}${l.volume ? ` #${l.volume}` : ""}`].filter(Boolean).join(" · ")}</span>
                  <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className="tag">{STATUS_LABEL[l.status]}</span>
                    {l.genero && <span className="tag" style={{ background: `color-mix(in srgb, ${corDoLivro(l.titulo, l.genero)} 16%, transparent)`, color: corDoLivro(l.titulo, l.genero) }}>{l.genero}</span>}
                    {l.nota ? <span className="tag" style={{ background: "color-mix(in srgb, var(--brass) 18%, transparent)", color: "var(--brass)" }}>★ {fmtNota(l.nota)}/10</span> : null}
                    {l.tags?.map(t => <span key={t} className="tag" style={{ background: "var(--line)", color: "var(--ink-soft)" }}>#{t}</span>)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EstanteVazia({ onNovo }: { onNovo: () => void }) {
  return (
    <div className="estante-vazia">
      <div className="shelf-row fantasma" aria-hidden>
        {[[44, 190], [52, 176], [38, 204]].map(([w, h], i) => <span key={i} className="spine-fantasma" style={{ width: w, height: h, transform: `rotate(${[-2, 0, 1.5][i]}deg)` }} />)}
        <Gato largura={190} estilo={{ marginBottom: -4, flex: "none" }} />
        <svg className="vasinho" width="64" height="110" viewBox="0 0 64 110" fill="none">
          <path d="M32 70 C30 50 18 44 10 30 M32 70 C34 46 46 40 54 22 M32 70 C32 52 32 36 32 14" stroke="var(--ok)" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="12" cy="30" rx="9" ry="5" transform="rotate(-40 12 30)" fill="var(--w-mint)" stroke="var(--ink)" strokeWidth="2" />
          <ellipse cx="53" cy="22" rx="9" ry="5" transform="rotate(40 53 22)" fill="var(--w-mint)" stroke="var(--ink)" strokeWidth="2" />
          <ellipse cx="32" cy="12" rx="5" ry="9" fill="var(--w-mint)" stroke="var(--ink)" strokeWidth="2" />
          <path d="M14 70 H50 L46 106 H18 Z" fill="var(--w-peach)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="shelf-plank" aria-hidden />
      <div style={{ textAlign: "center", marginTop: -10 }}>
        <div className="display" style={{ fontSize: 30 }}>Sua estante está vazia</div>
        <p className="muted" style={{ margin: "8px auto 18px", maxWidth: 380 }}>Toda biblioteca começa com uma primeira lombada. Que história vai inaugurar a sua?</p>
        <button className="btn btn-primary" onClick={onNovo}><Plus size={16} /> Colocar na estante</button>
      </div>
    </div>
  );
}

function Vazio({ titulo, texto, acao }: { titulo: string; texto: string; acao: React.ReactNode }) {
  return (
    <div style={{ textAlign: "center", padding: "64px 20px" }}>
      <div className="display" style={{ fontSize: 26 }}>{titulo}</div>
      <p className="muted" style={{ margin: "8px 0 20px" }}>{texto}</p>
      {acao}
    </div>
  );
}

/** Lombadas em prateleiras de madeira. Dimensões derivam das páginas e do título. */
function Prateleira({ livros, onAbrir }: { livros: Livro[]; onAbrir: (id: string) => void }) {
  const [ref, largTotal] = useLargura();
  const GAP = 3, MARGEM = 28; // espaço entre lombadas e folga lateral (padding da fileira)
  const itens = livros.map(l => {
    const h = hash(l.titulo);
    const largura = Math.round(Math.min(58, Math.max(34, l.paginas ? 26 + l.paginas / (l.tipoProgresso === "capitulos" ? 6 : 14) : 36 + (h % 14))));
    const altura = Math.round(Math.min(236, Math.max(150, (l.tipoProgresso === "capitulos" ? 150 : 140) + (l.paginas ?? 200) / (l.tipoProgresso === "capitulos" ? 4 : 7) + (h % 18))));
    return { l, h, largura, altura };
  });
  // empacota cada prateleira pela largura real das lombadas, sem deixar nenhuma passar da madeira
  const util = Math.max(140, (largTotal || 600) - MARGEM);
  const linhas: typeof itens[] = [];
  let atual: typeof itens = [], usado = 0;
  for (const it of itens) {
    const ocupa = it.largura + GAP;
    if (atual.length && usado + ocupa > util + GAP) { linhas.push(atual); atual = []; usado = 0; }
    atual.push(it); usado += ocupa;
  }
  if (atual.length) linhas.push(atual);
  let n = 0;
  return (
    <div className="shelf" ref={ref}>
      {linhas.map((linha, r) => (
        <div key={r}>
          <div className="shelf-row">
            {linha.map(({ l, h, largura, altura }) => (
              <Lombada key={l.id} l={l} i={n++} largura={largura} altura={altura} fonte={["hand", "serif", "caps"][h % 3]} onAbrir={onAbrir} />
            ))}
          </div>
          <div className="shelf-plank" />
        </div>
      ))}
    </div>
  );
}
