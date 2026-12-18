"use client";

import { useRef, useState } from "react";
import { Search, Loader2 } from "lucide-react";
import type { Livro } from "@/lib/types";
import { buscarLivros, buscarSinopse, type ResultadoBusca } from "@/lib/busca";

/** Procura o livro pelo título e preenche capa, autor, páginas, gênero e sinopse. */
export default function BuscaLivro({ onEscolher }: { onEscolher: (dados: Partial<Livro>) => void }) {
  const [q, setQ] = useState("");
  const [itens, setItens] = useState<ResultadoBusca[] | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [aplicando, setAplicando] = useState<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);

  async function buscar() {
    if (q.trim().length < 2) return;
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    setCarregando(true); setErro(""); setItens(null);
    try { setItens(await buscarLivros(q, ctrl.current.signal)); }
    catch (e) { if ((e as Error).name !== "AbortError" || !ctrl.current?.signal.aborted) setErro("Não consegui buscar agora. Você pode preencher manualmente."); }
    finally { setCarregando(false); }
  }

  async function escolher(r: ResultadoBusca) {
    setAplicando(r.id);
    const sinopse = r.sinopse ?? (r.id.startsWith("/") ? await buscarSinopse(r.id) : undefined);
    onEscolher({
      titulo: r.titulo, autor: r.autor, capaUrl: r.capaUrl, genero: r.genero,
      ...(r.paginas ? { paginas: r.paginas, tipoProgresso: "paginas" as const } : {}),
      ...(sinopse ? { sinopse } : {}),
    });
    setAplicando(null); setItens(null); setQ("");
  }

  return (
    <div style={{ marginBottom: 18, padding: 14, borderRadius: 16, background: "var(--accent-soft)" }}>
      <label className="field"><span>Buscar livro e preencher sozinho</span>
        <div style={{ display: "flex", gap: 8 }}>
          <input className="input" type="search" placeholder="Título ou autor…" value={q} onChange={e => setQ(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); buscar(); } }} />
          <button type="button" className="btn btn-primary" onClick={buscar} disabled={carregando || q.trim().length < 2} aria-label="Buscar">
            {carregando ? <Loader2 size={16} className="girar" /> : <Search size={16} />}
          </button>
        </div>
      </label>
      {erro && <div role="alert" style={{ color: "var(--danger)", fontSize: 13, fontWeight: 600, marginTop: 10 }}>{erro}</div>}
      {itens && itens.length === 0 && <div className="muted" style={{ fontSize: 13, marginTop: 10 }}>Nada encontrado. Tente outro título ou preencha manualmente.</div>}
      {itens && itens.length > 0 && (
        <ul style={{ listStyle: "none", margin: "12px 0 0", padding: 0, display: "grid", gap: 6, maxHeight: 260, overflowY: "auto" }} aria-label="Resultados da busca">
          {itens.map(r => (
            <li key={r.id}>
              <button type="button" onClick={() => escolher(r)} disabled={!!aplicando} className="resultado-busca">
                {r.capaUrl ? <img src={r.capaUrl.replace("-L.jpg", "-S.jpg")} alt="" referrerPolicy="no-referrer" loading="lazy" /> : <span className="sem-capa">📚</span>}
                <span style={{ minWidth: 0, textAlign: "left" }}>
                  <span style={{ display: "block", fontWeight: 650, fontSize: 14 }}>{r.titulo}</span>
                  <span className="muted" style={{ display: "block", fontSize: 12 }}>{[r.autor, r.ano, r.paginas && `${r.paginas} págs`].filter(Boolean).join(" · ")}</span>
                </span>
                {aplicando === r.id && <Loader2 size={16} className="girar" style={{ marginLeft: "auto" }} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
