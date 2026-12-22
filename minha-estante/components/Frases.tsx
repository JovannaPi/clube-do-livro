"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Frase, Livro } from "@/lib/types";
import { criarFrase, excluirFrase } from "@/lib/store";
import { useEscape } from "@/lib/hooks";

import { Divisor } from "./Ilustracoes";
export default function Frases({ frases, livros }: { frases: Frase[]; livros: Livro[] }) {
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<Partial<Frase>>({});
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [livroFiltro, setLivroFiltro] = useState<string | null>(null);
  const fechar = () => { setAberto(false); setForm({}); setErro(""); };
  useEscape(aberto, fechar);

  const porLivro = useMemo(() => {
    const m = new Map<string, number>();
    frases.forEach(f => m.set(f.livro, (m.get(f.livro) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [frases]);
  const lista = livroFiltro ? frases.filter(f => f.livro === livroFiltro) : frases;
  const pode = !!form.texto?.trim() && !!form.livro?.trim() && !salvando;

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!pode) return;
    setSalvando(true); setErro("");
    try {
      await criarFrase({ texto: form.texto!.trim(), livro: form.livro!.trim(), autor: form.autor?.trim() || undefined, pagina: form.pagina || undefined });
      fechar();
    } catch { setErro("Não consegui salvar. Tente de novo."); }
    setSalvando(false);
  }

  return (
    <div>
      <div className="section-head" style={{ alignItems: "flex-end", marginBottom: 22 }}>
        <div><div className="eyebrow">Caderno de citações</div><h1 className="h1" style={{ marginTop: 8 }}>Frases</h1><Divisor /></div>
        <button className="btn btn-primary" onClick={() => setAberto(true)}><Plus size={16} /> Nova marcação</button>
      </div>

      {porLivro.length > 1 && (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6, marginBottom: 20 }}>
          <button className="chip" aria-pressed={!livroFiltro} onClick={() => setLivroFiltro(null)}>Todas <span className="chip-count">{frases.length}</span></button>
          {porLivro.map(([n, c]) => <button key={n} className="chip" aria-pressed={livroFiltro === n} onClick={() => setLivroFiltro(livroFiltro === n ? null : n)}>{n} <span className="chip-count">{c}</span></button>)}
        </div>
      )}

      {frases.length === 0 && (
        <button className="convite-frase" onClick={() => setAberto(true)}>
          <span className="display" style={{ fontSize: 30, display: "block" }}>Nenhuma frase ainda</span>
          <span className="q" style={{ display: "block", margin: "10px 0 14px" }}>“Guarde aqui as <mark>passagens que marcaram você</mark>.”</span>
          <span className="eyebrow">toque para anotar a primeira →</span>
        </button>
      )}

      <div className="quote-grid">
        {lista.map((f, i) => (
          <figure key={f.id} className="card quote-card reveal" style={{ "--i": i, margin: "0 0 20px" } as React.CSSProperties}>
            <span className="mark" aria-hidden>“</span>
            <blockquote className="q" style={{ margin: 0 }}>{f.texto}</blockquote>
            <figcaption style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 16 }}>
              <span className="muted" style={{ fontSize: 12, fontWeight: 700 }}>{[f.livro, f.autor, f.pagina ? `p. ${f.pagina}` : f.capitulo ? `cap. ${f.capitulo}` : "", f.origem === "clube" ? "do clube" : ""].filter(Boolean).join(" · ")}</span>
              {f.origem !== "clube" && <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label="Remover frase" title="Remover" onClick={() => confirm("Remover esta frase?") && excluirFrase(f.id)}><Trash2 size={14} /></button>}
            </figcaption>
          </figure>
        ))}
      </div>

      {aberto && (
        <div className="overlay center" onClick={fechar}>
          <form className="dialog" role="dialog" aria-modal="true" aria-label="Nova frase" onClick={e => e.stopPropagation()} onSubmit={salvar}>
            <h2 className="display" style={{ fontSize: 26, marginBottom: 20 }}>Nova marcação</h2>
            <div style={{ display: "grid", gap: 14 }}>
              <label className="field"><span>Frase *</span><textarea className="input" autoFocus rows={4} value={form.texto ?? ""} onChange={e => setForm(f => ({ ...f, texto: e.target.value }))} /></label>
              <label className="field"><span>Livro *</span><input className="input" list="fr-livros" value={form.livro ?? ""} onChange={e => setForm(f => ({ ...f, livro: e.target.value }))} /><datalist id="fr-livros">{livros.map(l => <option key={l.id} value={l.titulo} />)}</datalist></label>
              <label className="field"><span>Página</span><input className="input" type="number" inputMode="numeric" min={1} value={form.pagina ?? ""} onChange={e => setForm(f => ({ ...f, pagina: e.target.value ? Number(e.target.value) : undefined }))} placeholder="Opcional" /></label>
              <label className="field"><span>Autor</span><input className="input" value={form.autor ?? ""} onChange={e => setForm(f => ({ ...f, autor: e.target.value }))} placeholder="Opcional" /></label>
            </div>
            {erro && <div role="alert" style={{ color: "var(--danger)", fontSize: 13, fontWeight: 600, marginTop: 12 }}>{erro}</div>}
            <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
              <button type="button" className="btn" style={{ flex: 1 }} onClick={fechar}>Cancelar</button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={!pode}>{salvando ? "Salvando…" : "Salvar frase"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
