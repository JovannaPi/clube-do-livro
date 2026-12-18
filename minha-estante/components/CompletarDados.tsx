"use client";

import { useRef, useState } from "react";
import { Loader2, Wand2 } from "lucide-react";
import type { Livro } from "@/lib/types";
import { completarLivro, precisaCompletar } from "@/lib/completar";

const espera = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Procura capa, autor, sinopse e páginas dos livros que não têm, um por vez, sem sobrescrever nada. */
export default function CompletarDados({ livros }: { livros: Livro[] }) {
  const pendentes = livros.filter(l => precisaCompletar(l) && !l.buscouDadosEm);
  const [fase, setFase] = useState<"ocioso" | "rodando">("ocioso");
  const [prog, setProg] = useState({ i: 0, n: 0 });
  const [resumo, setResumo] = useState("");
  const parar = useRef(false);

  async function rodar() {
    const fila = [...pendentes];
    if (!fila.length) return;
    if (!confirm(`Buscar capa, autor, sinopse e páginas de ${fila.length} ${fila.length === 1 ? "livro" : "livros"}? Só o que está vazio é preenchido; nada do que você escreveu muda.`)) return;
    parar.current = false; setResumo(""); setFase("rodando");
    let completos = 0, semResultado = 0, falhas = 0, feitos = 0;
    for (const l of fila) {
      if (parar.current) break;
      setProg({ i: feitos + 1, n: fila.length });
      const r = await completarLivro(l);
      if (r.falhou) { falhas++; if (falhas >= 3) break; }
      else if (r.campos.length) completos++; else semResultado++;
      feitos++;
      await espera(450);
    }
    setFase("ocioso");
    const partes = [`${completos} ${completos === 1 ? "livro completado" : "livros completados"}`];
    if (semResultado) partes.push(`${semResultado} sem resultado`);
    setResumo(falhas >= 3 ? `As fontes de livros estão fora do ar agora (${partes.join(", ")}). Tente de novo mais tarde.` : parar.current ? `Parei por aqui: ${partes.join(", ")}.` : `Pronto: ${partes.join(", ")}.`);
  }

  if (fase === "rodando") {
    return (
      <span role="status" aria-live="polite" style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700 }}>
        <Loader2 size={15} className="girar" /> Completando {prog.i} de {prog.n}…
        <button className="btn btn-sm" onClick={() => { parar.current = true; }}>Parar</button>
      </span>
    );
  }
  return (
    <>
      {resumo && <span role="status" aria-live="polite" className="muted" style={{ fontSize: 13, fontWeight: 600, alignSelf: "center" }}>{resumo}</span>}
      {pendentes.length > 0 && <button className="btn" onClick={rodar}><Wand2 size={16} /> Completar dados ({pendentes.length})</button>}
    </>
  );
}
