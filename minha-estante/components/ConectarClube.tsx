"use client";

import { useState } from "react";
import { Loader2, Users, X } from "lucide-react";
import { entrarNoClube, sairDoClube, type EstadoClube } from "@/lib/clube";
import { useEscape } from "@/lib/hooks";

/** Liga a estante ao clube do livro do calendário (só leitura): o que você lê lá passa a contar aqui. */
export default function ConectarClube({ estado, repetidos }: { estado: EstadoClube; repetidos: number }) {
  const [aberto, setAberto] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  useEscape(aberto, () => setAberto(false));

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true); setErro("");
    try { await entrarNoClube(email, senha); setAberto(false); setSenha(""); }
    catch (x) { setErro((x as Error).message); }
    setEnviando(false);
  }

  if (estado.situacao === "carregando") return null;
  const conectado = estado.situacao === "conectado";
  return (
    <div className="clube-conectar">
      {conectado ? (
        <p className="muted" style={{ margin: 0, fontSize: 13 }} role="status">
          <Users size={14} style={{ verticalAlign: "-2px" }} /> Clube do livro conectado{estado.email ? ` (${estado.email})` : ""} · {estado.livros.length} {estado.livros.length === 1 ? "livro" : "livros"}
          {repetidos > 0 ? ` (${repetidos} já estavam na estante)` : ""}
          {estado.erro ? ` · ${estado.erro}` : ""}
          {" "}<button className="link-discreto" onClick={() => { if (confirm("Desconectar do clube? Os livros do clube saem da estante, mas nada é apagado lá.")) sairDoClube(); }}>Desconectar</button>
        </p>
      ) : (
        <button className="btn btn-sm" onClick={() => setAberto(true)}><Users size={14} /> Conectar ao clube do livro</button>
      )}
      {aberto && (
        <div className="overlay" onClick={() => setAberto(false)}>
          <form className="sheet" role="dialog" aria-modal="true" aria-label="Conectar ao clube do livro" onClick={e => e.stopPropagation()} onSubmit={entrar} style={{ maxWidth: 420 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <h2 className="display" style={{ fontSize: 28, margin: 0 }}>Clube do livro</h2>
              <button type="button" className="icon-btn" onClick={() => setAberto(false)} aria-label="Fechar"><X size={18} /></button>
            </div>
            <p className="muted" style={{ fontSize: 14, marginTop: 0 }}>Entre com a mesma conta do calendário. A estante só <b>lê</b> o clube: o que você está lendo, leu ou abandonou lá aparece aqui e conta no desafio. Nada é alterado no calendário.</p>
            <label className="field"><span>E-mail do calendário</span><input className="input" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
            <label className="field"><span>Senha</span><input className="input" type="password" required autoComplete="current-password" value={senha} onChange={e => setSenha(e.target.value)} /></label>
            {erro && <p role="alert" style={{ color: "var(--danger)", fontSize: 14, fontWeight: 700 }}>{erro}</p>}
            <button className="btn btn-primary" type="submit" disabled={enviando} style={{ marginTop: 8 }}>{enviando ? <Loader2 size={16} className="girar" /> : null} Conectar</button>
          </form>
        </div>
      )}
    </div>
  );
}
