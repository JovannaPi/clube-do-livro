"use client";

import { useState } from "react";
import type { Livro } from "@/lib/types";
import { corDoLivro } from "@/lib/theme";

type Props = { livro: Pick<Livro, "titulo" | "autor" | "capaUrl" | "genero">; children?: React.ReactNode; className?: string };

/** Capa do livro; se não há imagem (ou ela falha), gera uma capa tipográfica. */
export default function Capa({ livro, children, className = "" }: Props) {
  const [falhou, setFalhou] = useState(false);
  const cor = corDoLivro(livro.titulo, livro.genero);
  return (
    <span className={`cover ${className}`}>
      {livro.capaUrl && !falhou ? (
        <img src={livro.capaUrl} alt={`Capa de ${livro.titulo}`} loading="lazy" onError={() => setFalhou(true)} />
      ) : (
        <span className="cover-fallback" style={{ background: `linear-gradient(155deg, ${cor}, color-mix(in srgb, ${cor} 55%, #000))` }}>
          <span className="orn" />
          <span className="t">{livro.titulo}</span>
          <span className="a">{livro.autor}</span>
        </span>
      )}
      {children}
    </span>
  );
}
