"use client";

import { useState } from "react";
import type { Livro } from "@/lib/types";
import { corDoLivro, hash, padraoDoLivro, trama } from "@/lib/theme";

type Props = { livro: Pick<Livro, "titulo" | "autor" | "capaUrl" | "genero">; children?: React.ReactNode; className?: string };

/**
 * Capa do livro. Sem imagem (ou com a imagem quebrada), gera uma capa de tecido
 * com padrão por gênero e uma etiqueta manuscrita — cada livro fica diferente.
 */
export default function Capa({ livro, children, className = "" }: Props) {
  const [falhou, setFalhou] = useState(false);
  const temImagem = !!livro.capaUrl && !falhou;
  const cor = corDoLivro(livro.titulo, livro.genero);
  const padrao = padraoDoLivro(livro.titulo, livro.genero);
  const giro = (hash(livro.titulo) % 5) - 2; // -2°..2° para a etiqueta

  return (
    <span className={`cover ${temImagem ? "" : "cover-tecido"} ${className}`}>
      {temImagem ? (
        <img src={livro.capaUrl} alt={`Capa de ${livro.titulo}`} loading="lazy" onError={() => setFalhou(true)} />
      ) : (
        <span className="tecido" role="img" aria-label={`Capa de ${livro.titulo}`}
          style={{ "--cor": cor, "--trama": trama(padrao) } as React.CSSProperties}>
          <span className="tecido-faixa" />
          <span className="etiqueta" style={{ transform: `rotate(${giro}deg)` }}>
            <span className="t">{livro.titulo}</span>
            {livro.autor && <span className="a">{livro.autor}</span>}
          </span>
        </span>
      )}
      {children}
    </span>
  );
}
