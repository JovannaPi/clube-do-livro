"use client";

import { useMemo } from "react";
import { X } from "lucide-react";
import type { Frase, Livro } from "@/lib/types";
import { fmtNota, resumoDoAno } from "@/lib/utils";
import { useEscape } from "@/lib/hooks";
import { Divisor, Gato } from "./Ilustracoes";
import EstanteDoAno from "./EstanteDoAno";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const horas = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min` : ""}` : `${min} min`);

/** "Seu ano em livros": números, curiosidades, uma frase e a estante do ano. */
export default function Retrospectiva({ livros, frases, ano, onFechar, onAbrir }: { livros: Livro[]; frases: Frase[]; ano: number; onFechar: () => void; onAbrir: (id: string) => void }) {
  useEscape(true, onFechar);
  const r = useMemo(() => resumoDoAno(livros, ano), [livros, ano]);
  const frase = useMemo(() => {
    const dosLidos = new Set(r.lidos.map(l => l.titulo.trim().toLowerCase()));
    const doAno = frases.filter(f => f.criadoEm.startsWith(String(ano)) || dosLidos.has(f.livro.trim().toLowerCase()));
    return doAno.length ? doAno[Math.floor(Math.random() * doAno.length)] : null;
  }, [frases, r.lidos, ano]);

  const itens: [string, string, string?][] = [
    [String(r.lidos.length), r.lidos.length === 1 ? "livro lido" : "livros lidos"],
    [r.paginas.toLocaleString("pt-BR"), "páginas viradas"],
    ...(r.minutos ? [[horas(r.minutos), "de leitura cronometrada"] as [string, string]] : []),
    ...(r.generoFavorito ? [[r.generoFavorito[0], `gênero favorito (${r.generoFavorito[1]})`] as [string, string]] : []),
    ...(r.melhorMes != null ? [[MESES[r.melhorMes], "o mês mais lido"] as [string, string]] : []),
  ];

  return (
    <div className="leitura" role="dialog" aria-modal="true" aria-label={`Retrospectiva ${ano}`}>
      <div className="retro">
        <div style={{ display: "flex", justifyContent: "flex-end" }}><button className="icon-btn" onClick={onFechar} aria-label="Fechar retrospectiva"><X size={18} /></button></div>
        <div style={{ textAlign: "center" }}>
          <div className="eyebrow">Retrospectiva</div>
          <h1 className="h1" style={{ marginTop: 8 }}>Seu {ano} em livros</h1>
          <div style={{ display: "flex", justifyContent: "center" }}><Divisor /></div>
        </div>

        {r.lidos.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <Gato largura={170} />
            <p className="muted" style={{ maxWidth: 340, margin: "12px auto 0" }}>Ainda não há livros concluídos em {ano}. Quando você terminar o primeiro, a retrospectiva começa a se montar.</p>
          </div>
        ) : (
          <>
            <div className="retro-numeros">
              {itens.map(([n, l]) => <div key={l} className="card stat"><div className="n" style={{ fontSize: n.length > 9 ? 28 : n.length > 5 ? 38 : 54 }}>{n}</div><div className="l">{l}</div></div>)}
            </div>
            <ul className="retro-curiosidades">
              {r.maisRapido && <li><b>Leitura mais veloz:</b> {r.maisRapido.l.titulo} <span className="muted">({r.maisRapido.d} {r.maisRapido.d === 1 ? "dia" : "dias"})</span></li>}
              {r.maisLongo && <li><b>O mais longo:</b> {r.maisLongo.titulo} <span className="muted">({r.maisLongo.paginas} págs)</span></li>}
              {r.melhorNota && <li><b>Maior nota:</b> {r.melhorNota.titulo} <span className="muted">({fmtNota(r.melhorNota.nota!)}/10)</span></li>}
            </ul>
            {frase && (
              <figure className="quote-hero" style={{ margin: "26px 0" }}>
                <blockquote className="q" style={{ margin: 0 }}>“{frase.texto}”</blockquote>
                <figcaption className="muted" style={{ fontSize: 13, marginTop: 10, fontWeight: 700 }}>{frase.livro}</figcaption>
              </figure>
            )}
            <EstanteDoAno livros={livros} ano={ano} onAbrir={id => { onFechar(); onAbrir(id); }} />
          </>
        )}
      </div>
    </div>
  );
}
