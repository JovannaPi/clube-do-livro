import type { Frase } from "@/lib/types";

/** Até 3 frases salvas (da estante e do clube) espalhadas pelas margens, em todas as abas (só telas largas). */
export default function FrasesLaterais({ frases, aba }: { frases: Frase[]; aba: string }) {
  if (!frases.length) return null;
  return (
    <div className={`lat-frases aba-${aba}`} aria-hidden>
      {frases.map((f, i) => (
        <figure key={f.id} className={`rf-${i}`}>
          <blockquote>“{f.texto.length > 96 ? f.texto.slice(0, 93).trimEnd() + "…" : f.texto}”</blockquote>
          <figcaption>{f.livro}</figcaption>
        </figure>
      ))}
    </div>
  );
}
