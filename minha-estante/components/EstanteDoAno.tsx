"use client";

import { useMemo, useState } from "react";
import { Share2 } from "lucide-react";
import type { Livro } from "@/lib/types";
import { corDoLivro, hash, padraoDoLivro, trama } from "@/lib/theme";
import { useCorDaCapa } from "@/lib/corCapa";
import { fmtNota, resumoDoAno } from "@/lib/utils";
import { estanteDoAnoImagem } from "@/lib/imagens";
import ImagemDialog from "./ImagemDialog";

function LombadaAno({ l, largura, altura, onAbrir }: { l: Livro; largura: number; altura: number; onAbrir?: (id: string) => void }) {
  const cor = useCorDaCapa(l.capaUrl) ?? corDoLivro(l.titulo, l.genero);
  return (
    <button className="spine" aria-label={l.titulo} title={`${l.titulo}${l.nota ? ` · ${fmtNota(l.nota)}/10` : ""}`} onClick={() => onAbrir?.(l.id)}
      style={{ width: largura, height: altura, backgroundColor: cor, "--trama": `url("${trama(padraoDoLivro(l.titulo, l.genero))}")` } as React.CSSProperties}>
      <span className="spine-title" style={{ fontSize: 13 }}>{l.titulo}</span>
    </button>
  );
}

/** Uma prateleira com uma lombada para cada livro lido no ano. */
export default function EstanteDoAno({ livros, ano, onAbrir }: { livros: Livro[]; ano: number; onAbrir?: (id: string) => void }) {
  const lidos = useMemo(() => resumoDoAno(livros, ano).lidos.sort((a, b) => (a.dataFim ?? "").localeCompare(b.dataFim ?? "")), [livros, ano]);
  const [imagem, setImagem] = useState(false);
  const porLinha = 14;
  const linhas = Array.from({ length: Math.max(1, Math.ceil(lidos.length / porLinha)) }, (_, i) => lidos.slice(i * porLinha, (i + 1) * porLinha));

  return (
    <section className="estante-ano" aria-label={`Estante de ${ano}`}>
      <div className="section-head">
        <h2 className="h2">Estante de {ano}</h2>
        <button className="btn btn-sm" disabled={!lidos.length} onClick={() => setImagem(true)}><Share2 size={14} /> Salvar imagem</button>
      </div>
      {lidos.length === 0 ? <p className="muted" style={{ fontSize: 14 }}>Cada livro que você terminar em {ano} vira uma lombada aqui.</p> : linhas.map((linha, r) => (
        <div key={r}>
          <div className="shelf-row" style={{ minHeight: 150, padding: 0 }}>
            {linha.map(l => {
              const h = hash(l.titulo);
              const largura = Math.round(Math.min(40, Math.max(22, 18 + (l.paginas ?? 200) / 18)));
              const altura = Math.round(100 + ((l.paginas ?? 200) % 60) + (h % 14));
              return <LombadaAno key={l.id} l={l} largura={largura} altura={altura} onAbrir={onAbrir} />;
            })}
          </div>
          <div className="shelf-plank" style={{ marginBottom: 18 }} />
        </div>
      ))}
      {imagem && <ImagemDialog titulo={`Meu ${ano} em livros`} arquivo={`estante-${ano}.png`} texto={`Meu ${ano} em livros: ${lidos.length} lidos.`} chave={`${ano}-${lidos.length}`}
        gerar={() => estanteDoAnoImagem(livros, ano)} onFechar={() => setImagem(false)} />}
    </section>
  );
}
