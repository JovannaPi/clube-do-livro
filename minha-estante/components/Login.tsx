"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { entrarNaConta } from "@/lib/conta";

/** Tela de entrada: sem login, ninguém vê nem altera a estante. */
export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true); setErro("");
    try { await entrarNaConta(email, senha); }
    catch (x) { setErro((x as Error).message); }
    setEnviando(false);
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <form className="card" onSubmit={entrar} aria-label="Entrar na estante" style={{ width: "100%", maxWidth: 380, padding: 24 }}>
        <h1 className="display" style={{ fontSize: 34, margin: "0 0 4px" }}>Minha Estante</h1>
        <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>Entre para ver os seus livros.</p>
        <label className="field"><span>E-mail</span><input className="input" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="field"><span>Senha</span><input className="input" type="password" required autoComplete="current-password" value={senha} onChange={e => setSenha(e.target.value)} /></label>
        {erro && <p role="alert" style={{ color: "var(--danger)", fontSize: 14, fontWeight: 700 }}>{erro}</p>}
        <button className="btn btn-primary" type="submit" disabled={enviando} style={{ marginTop: 8, width: "100%" }}>{enviando ? <Loader2 size={16} className="girar" /> : null} Entrar</button>
      </form>
    </main>
  );
}
