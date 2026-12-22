import type { Frase } from "@/lib/types";

/* Ilustrações de caderno nas laterais da tela Início (só em telas largas). Puramente decorativo. */
export default function Rabiscos({ frases = [] }: { frases?: Frase[] }) {
  return (
    <div className="rabiscos" aria-hidden>
      <img className="rab-livros" src="/ilustracoes/livros.webp" alt="" width={190} height={150} loading="lazy" decoding="async" />
      <img className="rab-flores" src="/ilustracoes/flores.webp" alt="" width={110} height={160} loading="lazy" decoding="async" />
      <img className="rab-brilho" src="/ilustracoes/brilhos.webp" alt="" width={52} height={50} loading="lazy" decoding="async" />
      {frases.length > 0 && (
        <div className="rab-frases">
          {frases.map((f, i) => (
            <figure key={f.id} className={`rf-${i}`}><blockquote>“{f.texto.length > 96 ? f.texto.slice(0, 93).trimEnd() + "…" : f.texto}”</blockquote><figcaption>{f.livro}</figcaption></figure>
          ))}
        </div>
      )}
    </div>
  );
}
