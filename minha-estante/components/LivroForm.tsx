"use client";

import { useState } from "react";
import type { Livro } from "@/lib/types";
import { GENERO_CORES } from "@/lib/theme";
import { lerTags } from "@/lib/utils";
import { useEscape } from "@/lib/hooks";
import BuscaLivro from "./BuscaLivro";

type Props = { inicial?: Livro; generosExtras: string[]; onSalvar: (dados: Partial<Livro>) => Promise<void>; onFechar: () => void };
const num = (v: string) => (v === "" ? undefined : Math.max(0, Number(v)));

export default function LivroForm({ inicial, generosExtras, onSalvar, onFechar }: Props) {
  const [form, setForm] = useState<Partial<Livro>>(inicial ?? { status: "quero_ler", tipoProgresso: "paginas" });
  const [tagsTxt, setTagsTxt] = useState((inicial?.tags ?? []).join(", "));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  useEscape(true, onFechar);

  const set = <K extends keyof Livro>(k: K, v: Livro[K] | undefined) => setForm(f => ({ ...f, [k]: v }));
  const pode = !!form.titulo?.trim() && !salvando;
  const generos = Array.from(new Set([...Object.keys(GENERO_CORES), ...generosExtras]));

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!pode) return;
    setSalvando(true); setErro("");
    try {
      const tags = lerTags(tagsTxt);
      await onSalvar({ ...form, titulo: form.titulo!.trim(), tags: tags.length ? tags : undefined });
    } catch {
      setErro("Não consegui salvar. Verifique a conexão e tente de novo.");
      setSalvando(false);
    }
  }

  return (
    <div className="overlay center" onClick={onFechar}>
      <form className="dialog" role="dialog" aria-modal="true" aria-label={inicial ? "Editar título" : "Novo título"} onClick={e => e.stopPropagation()} onSubmit={enviar}>
        <div className="eyebrow">{inicial ? "Editar" : "Cadastrar"}</div>
        <h2 className="display" style={{ fontSize: 28, margin: "6px 0 22px" }}>{inicial ? "Editar título" : "Novo título"}</h2>

        <BuscaLivro onEscolher={d => setForm(f => ({ ...f, ...d }))} />

        <div style={{ display: "grid", gap: 14 }}>
          <label className="field"><span>Título *</span><input className="input" autoFocus required value={form.titulo ?? ""} onChange={e => set("titulo", e.target.value)} placeholder="Ex: A Vilã Reencarnada…" /></label>
          <label className="field"><span>Autor</span><input className="input" value={form.autor ?? ""} onChange={e => set("autor", e.target.value)} /></label>
          <label className="field"><span>URL da capa</span><input className="input" type="url" value={form.capaUrl ?? ""} onChange={e => set("capaUrl", e.target.value)} placeholder="https://…" /></label>

          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
            <label className="field"><span>Série / coleção</span><input className="input" value={form.serie ?? ""} onChange={e => set("serie", e.target.value)} /></label>
            <label className="field"><span>Volume</span><input className="input" type="number" min={0} value={form.volume ?? ""} onChange={e => set("volume", num(e.target.value))} /></label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label className="field"><span>Gênero</span>
              <input className="input" list="generos" value={form.genero ?? ""} onChange={e => set("genero", e.target.value)} />
              <datalist id="generos">{generos.map(g => <option key={g} value={g} />)}</datalist></label>
            <label className="field">
              <span style={{ display: "flex", justifyContent: "space-between" }}>Tamanho
                <span style={{ display: "flex", gap: 8 }}>
                  {(["paginas", "capitulos"] as const).map(tp => <button key={tp} type="button" onClick={() => set("tipoProgresso", tp)} style={{ background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer", color: form.tipoProgresso === tp ? "var(--accent)" : "var(--ink-soft)", textDecoration: form.tipoProgresso === tp ? "underline" : "none" }}>{tp === "paginas" ? "págs" : "cap."}</button>)}
                </span>
              </span>
              <input className="input" type="number" min={0} value={form.paginas ?? ""} onChange={e => set("paginas", num(e.target.value))} />
            </label>
          </div>

          <label className="field"><span>Tags (separadas por vírgula)</span><input className="input" value={tagsTxt} onChange={e => setTagsTxt(e.target.value)} placeholder="releitura, indicação, clube…" /></label>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label className="field"><span>Início da leitura</span><input className="input" type="date" value={form.dataInicio ?? ""} onChange={e => set("dataInicio", e.target.value || undefined)} /></label>
            <label className="field"><span>Fim da leitura</span><input className="input" type="date" min={form.dataInicio} value={form.dataFim ?? ""} onChange={e => set("dataFim", e.target.value || undefined)} /></label>
          </div>

          <label className="field"><span>Sinopse</span><textarea className="input" rows={2} value={form.sinopse ?? ""} onChange={e => set("sinopse", e.target.value)} /></label>
          <label className="field"><span>Minha resenha / teorias</span><textarea className="input" rows={3} value={form.resenha ?? ""} onChange={e => set("resenha", e.target.value)} /></label>

          <div>
            <div className="field"><span>Status</span></div>
            <div className="seg" role="group" aria-label="Status">
              {([["quero_ler", "Quero ler"], ["lendo", "Lendo"], ["lido", "Lido"], ["abandonado", "Abandonado"]] as const).map(([s, n]) => <button key={s} type="button" aria-pressed={form.status === s} onClick={() => set("status", s)}>{n}</button>)}
            </div>
          </div>
        </div>

        {erro && <div role="alert" style={{ color: "var(--danger)", fontSize: 13, fontWeight: 600, marginTop: 14 }}>{erro}</div>}
        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          <button type="button" className="btn" style={{ flex: 1 }} onClick={onFechar}>Cancelar</button>
          <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={!pode}>{salvando ? "Salvando…" : inicial ? "Salvar alterações" : "Salvar na estante"}</button>
        </div>
      </form>
    </div>
  );
}
