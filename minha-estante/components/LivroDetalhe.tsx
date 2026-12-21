"use client";

import { BookOpen, Check, Clock, Loader2, Pencil, Share2, Heart, Trash2, Wand2, X } from "lucide-react";
import type { Colecao, Frase, Livro, Status } from "@/lib/types";
import { corDoLivro } from "@/lib/theme";
import { diasDeLeitura, fmtNota, formatarData, unidade } from "@/lib/utils";
import { useEscape, useTilt } from "@/lib/hooks";
import { alternarColecao, atualizarLivro, excluirLivro, mudarStatus } from "@/lib/store";
import Capa from "./Capa";
import ProgressoControle from "./ProgressoControle";
import DiarioDoClube from "./DiarioDoClube";
import { Carimbo } from "./Carimbo";
import { completarLivro, precisaCompletar } from "@/lib/completar";
import SelosEspeciais from "./SelosDoLivro";
import { ClimaRitmo, ParouNaPagina, Releituras } from "./DetalhesDaLeitura";
import { LinhaDoTempo, Selos } from "./DiarioLivro";
import ImagemDialog from "./ImagemDialog";
import { cartaoDoLivro } from "@/lib/imagens";
import { useState } from "react";

type Props = { livro: Livro; frases: Frase[]; colecoes: Colecao[]; onFechar: () => void; onEditar: () => void; onConcluido: (l: Livro) => void; onLer?: (id: string) => void; todos?: Livro[] };

export default function LivroDetalhe({ livro: l, frases, colecoes, onFechar, onEditar, onConcluido, onLer, todos = [] }: Props) {
  const [cartao, setCartao] = useState(false);
  const [fraseCartao, setFraseCartao] = useState("");
  useEscape(true, onFechar);
  const tilt = useTilt(9);
  const dias = l.status === "lido" ? diasDeLeitura(l.dataInicio, l.dataFim) : null;
  const citacoes = frases.filter(f => f.livro.trim().toLowerCase() === l.titulo.trim().toLowerCase());
  const cor = corDoLivro(l.titulo, l.genero);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState("");
  const clube = !!l.doClube;

  async function status(s: Status) {
    if (s === l.status) return;
    await mudarStatus(l, s);
    if (s === "lido") onConcluido(l);
  }
  async function remover() {
    if (!confirm(`Remover "${l.titulo}" da estante? Isso não pode ser desfeito.`)) return;
    await excluirLivro(l.id);
    onFechar();
  }

  return (
    <div className="overlay" onClick={onFechar}>
      <aside className="sheet" role="dialog" aria-modal="true" aria-label={l.titulo} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}>
          <button className="icon-btn" onClick={onFechar} aria-label="Fechar"><X size={18} /></button>
        </div>

        <div className="sheet-hero">
          <div className="tilt" {...tilt} style={{ width: 128, flex: "none", position: "relative" }}><Capa livro={l} />{l.status === "lido" && <span className="carimbo-grande" aria-hidden><Carimbo tamanho={84} forte semData s={{ curto: "LIDO", cor: "#c0392b", Icone: Check, forma: "festonado", data: l.dataFim || "lido", centro: l.nota ? String(l.nota) : undefined }} /></span>}</div>
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div className="eyebrow" style={{ color: cor }}>{l.genero ?? "Sem gênero"}</div>
            <h2 className="display" style={{ fontSize: 40, lineHeight: .95, margin: "8px 0" }}>{l.titulo}</h2>
            {l.serie && <div style={{ color: "var(--accent)", fontWeight: 700, fontSize: 13 }}>{l.serie}{l.volume ? ` · vol. ${l.volume}` : ""}</div>}
            <div className="muted" style={{ fontSize: 14, marginTop: 2 }}>{l.autor}</div>
            {l.paginas ? <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{l.paginas} {unidade(l)}</div> : null}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: "auto", paddingTop: 14 }}>
              {l.status === "lendo" && onLer && <button className="btn btn-sm btn-primary" onClick={() => onLer(l.id)}><BookOpen size={14} /> Ler agora</button>}
              <button className="btn btn-sm" aria-pressed={!!l.favorito} onClick={() => atualizarLivro(l.id, { favorito: !l.favorito })} style={l.favorito ? { color: "var(--rose)", borderColor: "var(--rose)" } : undefined}>
                <Heart size={14} fill={l.favorito ? "currentColor" : "none"} /> {l.favorito ? "Favorito" : "Favoritar"}
              </button>
              {!clube && <button className="btn btn-sm" onClick={onEditar}><Pencil size={14} /> Editar</button>}
            </div>
          </div>
        </div>

        {clube && <div className="note-box" style={{ marginBottom: 20 }} role="note"><b>Do clube do livro.</b> Status, nota e progresso vêm do calendário (mude por lá). Aqui você pode medir seu tempo de leitura, favoritar e guardar em coleções; isso fica só na estante e conta nos desafios e nas estatísticas.</div>}

        {(precisaCompletar(l) || aviso) && (
          <div style={{ marginBottom: 20 }}>
            {precisaCompletar(l) && <button className="btn btn-sm" disabled={buscando} onClick={async () => {
              setBuscando(true); setAviso("");
              const r = await completarLivro(l);
              setAviso(r.falhou ? "As fontes de livros estão fora do ar agora. Tente de novo daqui a pouco." : r.campos.length ? `Completei: ${r.campos.join(", ")}.` : "Não achei mais dados para este livro.");
              setBuscando(false);
            }}>{buscando ? <Loader2 size={14} className="girar" /> : <Wand2 size={14} />} Completar dados</button>}
            {aviso && <span role="status" aria-live="polite" className="muted" style={{ marginLeft: precisaCompletar(l) ? 10 : 0, fontSize: 13, fontWeight: 600 }}>{aviso}</span>}
          </div>
        )}

        {l.tags && l.tags.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 20 }}>{l.tags.map(t => <span key={t} className="tag">#{t}</span>)}</div>}

        {!clube && <><div className="eyebrow" style={{ marginBottom: 10 }}>Status</div>
        <div className="seg" role="group" aria-label="Status da leitura" style={{ marginBottom: 24 }}>
          {([["quero_ler", "Quero ler"], ["lendo", "Lendo"], ["lido", "Lido"], ["abandonado", "Abandonado"]] as const).map(([s, nome]) => (
            <button key={s} aria-pressed={l.status === s} onClick={() => status(s)}>{nome}</button>
          ))}
        </div></>}

        {l.status === "lendo" && l.paginas ? <div style={{ marginBottom: 24 }}><ProgressoControle livro={l} /></div> : null}
        {l.status === "abandonado" && <ParouNaPagina livro={l} />}

        {dias && (
          <div className="note-box" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <Clock size={18} color="var(--accent)" />
            <strong>Lido em {dias} {dias === 1 ? "dia" : "dias"}</strong>
            <span className="muted" style={{ marginLeft: "auto", fontSize: 12 }}>{formatarData(l.dataInicio)} → {formatarData(l.dataFim)}</span>
          </div>
        )}

        {clube && l.nota != null && <div className="eyebrow" style={{ marginBottom: 20 }}>Sua nota no clube · {fmtNota(l.nota)}/10</div>}
        {l.status === "lido" && !clube && (
          <div style={{ marginBottom: 24 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>Sua avaliação{l.nota ? ` · ${fmtNota(l.nota)}/10` : ""}</div>
            <div className="notas">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                <button key={n} className={n <= Math.floor(l.nota ?? 0) ? "on" : n === Math.ceil(l.nota ?? 0) && !Number.isInteger(l.nota ?? 0) ? "meia" : ""} aria-label={`Nota ${n}`} aria-pressed={l.nota === n} onClick={() => atualizarLivro(l.id, { nota: l.nota === n ? undefined : n })}>{n}</button>
              ))}
            </div>
            {l.nota != null && (
              <button className="btn btn-sm" style={{ marginTop: 10 }} aria-label="Meio ponto a mais" aria-pressed={!Number.isInteger(l.nota)} disabled={l.nota >= 10}
                onClick={() => atualizarLivro(l.id, { nota: Number.isInteger(l.nota) ? l.nota! + 0.5 : l.nota! - 0.5 })}>{Number.isInteger(l.nota) ? "+ meio ponto" : "tirar o meio ponto"}</button>
            )}
          </div>
        )}
        {clube && l.status === "lendo" && <DiarioDoClube livro={l} />}
        {l.status !== "quero_ler" && <ClimaRitmo livro={l} />}
        {l.status === "lido" && !clube && <Releituras livro={l} />}

        {l.status === "lido" && !clube && (
          <label className="conta-desafio">
            <input type="checkbox" checked={!l.foraDoDesafio} onChange={e => atualizarLivro(l.id, { foraDoDesafio: e.target.checked ? undefined : true })} />
            <span>Conta no desafio do mês e na meta do ano<small>{l.foraDoDesafio ? "Desmarcado: lido antes, não entra nas metas." : "Desmarque se já tinha lido antes de usar a estante."}</small></span>
          </label>
        )}

        <SelosEspeciais livro={l} todos={todos} />
        <Selos livro={l} todos={todos} />
        <LinhaDoTempo livro={l} frases={frases} />

        {l.status === "lido" && <button className="btn btn-sm" style={{ marginBottom: 22 }} onClick={() => setCartao(true)}><Share2 size={14} /> Cartão para compartilhar</button>}

        {l.sinopse && <div style={{ marginBottom: 20 }}><div className="eyebrow" style={{ marginBottom: 8 }}>Sinopse</div><div className="note-box">{l.sinopse}</div></div>}
        {l.resenha && <div style={{ marginBottom: 20 }}><div className="eyebrow" style={{ marginBottom: 8 }}>Resenha & teorias</div><div className="note-box resenha" style={{ whiteSpace: "pre-wrap" }}>{l.resenha}</div></div>}

        {colecoes.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Coleções</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {colecoes.map(c => <button key={c.id} className="chip" aria-pressed={!!l.colecoes?.includes(c.id)} onClick={() => alternarColecao(l, c.id)}>{c.nome}</button>)}
            </div>
          </div>
        )}

        {citacoes.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Frases marcadas ({citacoes.length})</div>
            <div style={{ display: "grid", gap: 10 }}>
              {citacoes.map(f => <div key={f.id} className="note-box display" style={{ fontStyle: "italic", fontSize: 16, lineHeight: 1.5 }}>{f.texto}{f.pagina ? <span className="muted" style={{ fontStyle: "normal", fontSize: 12, marginLeft: 8 }}>p. {f.pagina}</span> : null}</div>)}
            </div>
          </div>
        )}

        {!clube && <button className="btn btn-danger btn-sm" style={{ marginTop: 12 }} onClick={remover}><Trash2 size={14} /> Remover da estante</button>}
      </aside>
      {cartao && (
        <ImagemDialog titulo="Cartão do livro" arquivo={`${l.titulo.replace(/[^\w]+/g, "-").toLowerCase()}.png`} texto={`Terminei “${l.titulo}”!`} chave={`${l.id}|${fraseCartao}`}
          gerar={() => cartaoDoLivro(l, fraseCartao || undefined)} onFechar={() => setCartao(false)}
          controles={citacoes.length > 0 ? (
            <label className="field" style={{ marginBottom: 12 }}><span>Frase no cartão</span>
              <select className="input" value={fraseCartao} onChange={e => setFraseCartao(e.target.value)}>
                <option value="">Sem frase</option>
                {citacoes.map(f => <option key={f.id} value={f.texto}>{f.texto.slice(0, 60)}{f.texto.length > 60 ? "…" : ""}</option>)}
              </select>
            </label>) : undefined} />
      )}
    </div>
  );
}
