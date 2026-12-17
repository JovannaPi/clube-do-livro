"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Pencil, Plus, Trash2, Layers, Search, Check } from "lucide-react";
import type { Colecao, Livro } from "@/lib/types";
import { alternarColecao, atualizarColecao, criarColecao, excluirColecao } from "@/lib/store";
import { normalizar } from "@/lib/utils";
import { useEscape } from "@/lib/hooks";

import Capa from "./Capa";
import { Divisor, Gato } from "./Ilustracoes";

type Props = { colecoes: Colecao[]; livros: Livro[]; onAbrir: (id: string) => void };

export default function Colecoes({ colecoes, livros, onAbrir }: Props) {
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [form, setForm] = useState<"nova" | "editar" | null>(null);
  const [nomeSugerido, setNomeSugerido] = useState("");
  const [picker, setPicker] = useState(false);
  const aberta = colecoes.find(c => c.id === abertaId) ?? null;

  const doGrupo = (id: string) => livros.filter(l => l.colecoes?.includes(id));

  async function excluir(c: Colecao) {
    if (!confirm(`Excluir a coleção "${c.nome}"? Os livros continuam na estante.`)) return;
    await excluirColecao(c.id, livros);
    setAbertaId(null);
  }

  if (aberta) {
    const itens = doGrupo(aberta.id);
    const lidos = itens.filter(l => l.status === "lido").length;
    return (
      <div>
        <button className="btn btn-sm" onClick={() => setAbertaId(null)} style={{ marginBottom: 20 }}><ArrowLeft size={14} /> Coleções</button>
        <div className="section-head" style={{ alignItems: "flex-end", marginBottom: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div className="eyebrow">Coleção</div>
            <h1 className="h1" style={{ marginTop: 8 }}>{aberta.nome}</h1><Divisor />
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <button className="btn btn-primary" onClick={() => setPicker(true)}><Plus size={16} /> Adicionar livros</button>
            <button className="icon-btn" aria-label="Renomear coleção" title="Renomear" onClick={() => setForm("editar")}><Pencil size={16} /></button>
            <button className="icon-btn" aria-label="Excluir coleção" title="Excluir" onClick={() => excluir(aberta)} style={{ color: "var(--danger)" }}><Trash2 size={16} /></button>
          </div>
        </div>
        {aberta.descricao && <p className="muted" style={{ maxWidth: 560, margin: "0 0 8px" }}>{aberta.descricao}</p>}
        <p className="muted" style={{ fontSize: 13, margin: "0 0 28px" }}>{itens.length} {itens.length === 1 ? "livro" : "livros"} · {lidos} {lidos === 1 ? "lido" : "lidos"}</p>

        {itens.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <div className="display" style={{ fontSize: 24 }}>Coleção vazia</div>
            <p className="muted" style={{ margin: "8px 0 18px" }}>Escolha quais livros da estante entram aqui.</p>
            <button className="btn btn-primary" onClick={() => setPicker(true)}><Plus size={16} /> Adicionar livros</button>
          </div>
        ) : (
          <div className="grid-capas">
            {itens.map((l, i) => (
              <button key={l.id} className="capa-item reveal" style={{ "--i": i } as React.CSSProperties} onClick={() => onAbrir(l.id)} aria-label={l.titulo}>
                <Capa livro={l} />
                <span className="capa-meta" style={{ display: "block" }}>
                  <span className="t" style={{ display: "block" }}>{l.titulo}</span>
                  <span className="a" style={{ display: "block" }}>{l.autor}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {picker && <Seletor colecao={aberta} livros={livros} onFechar={() => setPicker(false)} />}
        {form === "editar" && <ColecaoForm inicial={aberta} nomesUsados={colecoes.filter(c => c.id !== aberta.id).map(c => c.nome)} onFechar={() => setForm(null)} onSalvar={async d => { await atualizarColecao(aberta.id, d); setForm(null); }} />}
      </div>
    );
  }

  return (
    <div>
      <div className="section-head" style={{ alignItems: "flex-end", marginBottom: 28 }}>
        <div><div className="eyebrow">Organize do seu jeito</div><h1 className="h1" style={{ marginTop: 8 }}>Coleções</h1><Divisor /></div>
        <button className="btn btn-primary" onClick={() => setForm("nova")}><Plus size={16} /> Nova coleção</button>
      </div>

      {colecoes.length === 0 ? (
        <div className="colecoes-vazias">
          <div className="colecoes-grid fantasmas">
            {["Favoritos da vida", "Lidos em " + new Date().getFullYear(), "Emprestados"].map((n, k) => (
              <button key={n} className="colecao-fantasma" style={{ "--r": `${[-2.5, 1.5, -1][k]}deg` } as React.CSSProperties} onClick={() => { setNomeSugerido(n); setForm("nova"); }} aria-label={`Usar nome ${n}`}>
                <Layers size={22} />
                <span className="display" style={{ fontSize: 24 }}>{n}</span>
                <span className="muted" style={{ fontSize: 12 }}>toque para criar</span>
              </button>
            ))}
          </div>
          <div style={{ textAlign: "center", marginTop: 36 }}>
            <Gato largura={170} estilo={{ marginBottom: 6 }} />
            <div className="display" style={{ fontSize: 28 }}>Nenhuma coleção ainda</div>
            <p className="muted" style={{ margin: "8px auto 18px", maxWidth: 420 }}>Crie listas como “Harry Potter”, “Para presentear” ou “Releituras” e agrupe seus livros nelas.</p>
            <button className="btn btn-primary" onClick={() => { setNomeSugerido(""); setForm("nova"); }}><Plus size={16} /> Criar a primeira</button>
          </div>
        </div>
      ) : (
        <>
          <div className="colecoes-grid">
            {colecoes.map((c, i) => {
              const itens = doGrupo(c.id);
              const lidos = itens.filter(l => l.status === "lido").length;
              const mostrar = itens.slice(0, 4);
              const cor = ["sun", "rose", "mint", "sky", "lav"][i % 5];
              return (
                <button key={c.id} className="colecao-card ficha reveal" data-w={cor} style={{ "--i": i } as React.CSSProperties} onClick={() => setAbertaId(c.id)} aria-label={`Abrir coleção ${c.nome}`}>
                  <span className="ficha-no" aria-hidden>Nº {String(i + 1).padStart(2, "0")}</span>
                  <span className="ficha-estante" aria-hidden>
                    {mostrar.map((l, k) => <span key={l.id} className="ficha-livro" style={{ "--k": k - (mostrar.length - 1) / 2 } as React.CSSProperties}><Capa livro={l} /></span>)}
                    {itens.length === 0 && [0, 1, 2].map(k => <span key={k} className="ficha-fantasma" style={{ height: 96 + k * 10 }} />)}
                    {itens.length > mostrar.length && <span className="ficha-mais">+{itens.length - mostrar.length}</span>}
                  </span>
                  <span className="ficha-base">
                    <span className="ficha-titulo">{c.nome}</span>
                    <span className="ficha-linha">
                      <span className="ficha-qtd">{itens.length} {itens.length === 1 ? "volume" : "volumes"}</span>
                      {itens.length > 0 && <span className="ficha-lidos">{lidos} {lidos === 1 ? "lido" : "lidos"}</span>}
                    </span>
                    {itens.length > 0 && (
                      <span className="tiques" role="img" aria-label={`${lidos} de ${itens.length} lidos`}>
                        {itens.slice(0, 30).map(l => <i key={l.id} data-s={l.status} />)}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="fim-acervo">
            <Gato largura={210} />
            <p>Todo bom acervo ganha uma gaveta nova.</p>
          </div>
        </>
      )}

      {form === "nova" && <ColecaoForm inicialNome={nomeSugerido} nomesUsados={colecoes.map(c => c.nome)} onFechar={() => setForm(null)} onSalvar={async d => { await criarColecao(d); setForm(null); }} />}
    </div>
  );
}

function ColecaoForm({ inicial, inicialNome, nomesUsados, onSalvar, onFechar }: { inicial?: Colecao; inicialNome?: string; nomesUsados: string[]; onSalvar: (d: { nome: string; descricao?: string }) => Promise<void>; onFechar: () => void }) {
  const [nome, setNome] = useState(inicial?.nome ?? inicialNome ?? "");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  useEscape(true, onFechar);
  const repetido = nomesUsados.some(n => normalizar(n) === normalizar(nome.trim()));
  const pode = !!nome.trim() && !repetido && !salvando;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!pode) return;
    setSalvando(true); setErro("");
    try { await onSalvar({ nome, descricao }); }
    catch { setErro("Não consegui salvar. Tente de novo."); setSalvando(false); }
  }

  return (
    <div className="overlay center" onClick={onFechar}>
      <form className="dialog" role="dialog" aria-modal="true" aria-label={inicial ? "Renomear coleção" : "Nova coleção"} onClick={e => e.stopPropagation()} onSubmit={enviar}>
        <h2 className="display" style={{ fontSize: 26, marginBottom: 20 }}>{inicial ? "Editar coleção" : "Nova coleção"}</h2>
        <div style={{ display: "grid", gap: 14 }}>
          <label className="field"><span>Nome *</span><input className="input" autoFocus maxLength={60} value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Harry Potter" /></label>
          {repetido && <div role="alert" style={{ color: "var(--danger)", fontSize: 13, fontWeight: 600, marginTop: -6 }}>Já existe uma coleção com esse nome.</div>}
          <label className="field"><span>Descrição</span><textarea className="input" rows={2} maxLength={200} value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Opcional" /></label>
        </div>
        {erro && <div role="alert" style={{ color: "var(--danger)", fontSize: 13, fontWeight: 600, marginTop: 12 }}>{erro}</div>}
        <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
          <button type="button" className="btn" style={{ flex: 1 }} onClick={onFechar}>Cancelar</button>
          <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={!pode}>{salvando ? "Salvando…" : inicial ? "Salvar" : "Criar coleção"}</button>
        </div>
      </form>
    </div>
  );
}

/** Marca/desmarca livros da estante para a coleção (grava na hora). */
function Seletor({ colecao, livros, onFechar }: { colecao: Colecao; livros: Livro[]; onFechar: () => void }) {
  const [busca, setBusca] = useState("");
  useEscape(true, onFechar);
  const lista = useMemo(() => {
    const q = normalizar(busca);
    return livros.filter(l => !q || normalizar(l.titulo).includes(q) || normalizar(l.autor).includes(q));
  }, [livros, busca]);
  return (
    <div className="overlay center" onClick={onFechar}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={`Livros de ${colecao.nome}`} onClick={e => e.stopPropagation()}>
        <h2 className="display" style={{ fontSize: 24, marginBottom: 14 }}>Livros em “{colecao.nome}”</h2>
        <label style={{ position: "relative", display: "block", marginBottom: 12 }}>
          <Search size={16} style={{ position: "absolute", left: 14, top: 14, color: "var(--ink-soft)" }} />
          <input className="input" style={{ paddingLeft: 40 }} type="search" aria-label="Buscar livro" placeholder="Buscar na estante…" value={busca} onChange={e => setBusca(e.target.value)} />
        </label>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6, maxHeight: "50vh", overflowY: "auto" }}>
          {lista.map(l => {
            const dentro = !!l.colecoes?.includes(colecao.id);
            return (
              <li key={l.id}>
                <button type="button" className="resultado-busca" role="checkbox" aria-checked={dentro} onClick={() => alternarColecao(l, colecao.id)} style={dentro ? { borderColor: "var(--accent)", background: "var(--accent-soft)" } : undefined}>
                  <span style={{ width: 22, height: 22, borderRadius: 7, border: "1.5px solid var(--accent)", background: dentro ? "var(--accent)" : "transparent", color: "var(--accent-ink)", display: "grid", placeItems: "center", flex: "none" }}>{dentro && <Check size={14} />}</span>
                  <span style={{ minWidth: 0, textAlign: "left" }}><span style={{ display: "block", fontWeight: 650, fontSize: 14 }}>{l.titulo}</span><span className="muted" style={{ fontSize: 12 }}>{l.autor}</span></span>
                </button>
              </li>
            );
          })}
          {lista.length === 0 && <li className="muted" style={{ fontSize: 14, padding: 12 }}>Nenhum livro encontrado.</li>}
        </ul>
        <button className="btn btn-primary" style={{ width: "100%", marginTop: 16 }} onClick={onFechar}>Pronto</button>
      </div>
    </div>
  );
}
