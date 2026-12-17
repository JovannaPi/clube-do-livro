import type { CSSProperties } from "react";

/** Traço levemente irregular, como gravura feita à mão. */
function Rabisco({ id, escala = 1.6 }: { id: string; escala?: number }) {
  return (
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={escala} />
    </filter>
  );
}

const Estrela = ({ x, y, r = 5 }: { x: number; y: number; r?: number }) => (
  <path d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`} fill="currentColor" />
);

/** Mascote da biblioteca: gato preto dormindo sobre uma pilha de livros (inspirado no ex-libris). */
export function Gato({ largura = 220, estilo }: { largura?: number; estilo?: CSSProperties }) {
  return (
    <svg className="gato" width={largura} viewBox="0 0 240 150" role="img" aria-label="Gato preto dormindo sobre uma pilha de livros" style={estilo}>
      <defs><Rabisco id="rab-gato" /></defs>
      <g filter="url(#rab-gato)" strokeLinecap="round" strokeLinejoin="round">
        {/* livros */}
        <g stroke="var(--ink)" strokeWidth="2.2">
          <rect x="26" y="108" width="190" height="28" rx="3" fill="var(--paper)" />
          <rect x="26" y="108" width="26" height="28" rx="3" fill="var(--c-livro-2, var(--w-sky))" />
          <path d="M60 116 H206 M60 122 H206 M60 128 H206" strokeWidth="1" opacity=".55" />
          <rect x="42" y="84" width="158" height="24" rx="3" fill="var(--paper)" />
          <rect x="164" y="84" width="36" height="24" rx="3" fill="var(--c-livro-1, var(--w-rose))" />
          <path d="M52 92 H156 M52 98 H156 M52 104 H156" strokeWidth="1" opacity=".55" />
        </g>
        {/* gato */}
        <g fill="var(--ink)">
          <path d="M60 84 C58 62 84 46 120 46 C158 46 184 62 184 84 Z" />
          <ellipse cx="68" cy="72" rx="22" ry="18" />
          <path d="M50 62 L53 40 L69 54 Z M72 54 L86 38 L90 60 Z" />
          <path d="M182 76 C208 80 218 102 206 124 C201 133 190 128 195 121 C203 106 199 94 180 90 Z" />
          <ellipse cx="98" cy="88" rx="12" ry="6" />
        </g>
        {/* detalhes em hachura e olhos fechados */}
        <g stroke="var(--paper)" strokeWidth="1.2" fill="none" opacity=".55">
          <path d="M100 58 C112 54 126 54 140 58 M96 68 C116 62 142 62 164 70 M108 78 C128 72 152 74 172 80" />
          <path d="M194 92 C198 100 200 110 197 118" />
        </g>
        <g stroke="var(--paper)" strokeWidth="1.8" fill="none">
          <path d="M57 72 Q62 76 67 72 M73 72 Q78 76 83 72" />
          <path d="M52 78 L38 76 M52 81 L40 85 M84 79 L96 77 M84 82 L95 86" strokeWidth="1" />
        </g>
        <path d="M58 55 L55 46 L63 52 Z M76 52 L83 44 L84 54 Z" fill="var(--c-orelha, var(--w-rose))" opacity=".8" />
      </g>
      <g color="var(--ink)" opacity=".85"><Estrela x={34} y={40} r={6} /><Estrela x={208} y={36} r={5} /><Estrela x={222} y={62} r={3} /><Estrela x={20} y={72} r={3} /></g>
    </svg>
  );
}

/** Raminho botânico, traço fino. */
export function Ramo({ tamanho = 34, espelhar = false }: { tamanho?: number; espelhar?: boolean }) {
  return (
    <svg width={tamanho} height={tamanho * 0.6} viewBox="0 0 50 30" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden style={espelhar ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M2 17 C14 17 30 15 46 8" />
      {[[10, 17, 8], [18, 16.5, -8], [26, 15.5, 8], [34, 13.5, -8], [41, 10.5, 6]].map(([x, y, d], i) => (
        <path key={i} d={d > 0 ? `M${x} ${y} C${x + 1} ${y - 6} ${x + 7} ${y - 8} ${x + 9} ${y - 8} C${x + 8} ${y - 2} ${x + 4} ${y} ${x} ${y}Z` : `M${x} ${y} C${x + 1} ${y + 6} ${x + 7} ${y + 8} ${x + 9} ${y + 8} C${x + 8} ${y + 2} ${x + 4} ${y} ${x} ${y}Z`} fill="currentColor" fillOpacity=".12" />
      ))}
    </svg>
  );
}

/** Filete de cabeçalho: linha fina com lua, ramo e estrela no meio. */
export function Divisor() {
  return (
    <div className="divisor" aria-hidden>
      <span />
      <Ramo espelhar tamanho={30} />
      <svg width="16" height="16" viewBox="0 0 16 16"><path d="M11 2 A6.5 6.5 0 1 0 14 11 A5 5 0 0 1 11 2Z" fill="currentColor" /></svg>
      <svg width="10" height="10" viewBox="0 0 10 10"><Estrela x={5} y={5} r={4.5} /></svg>
      <Ramo tamanho={30} />
      <span />
    </div>
  );
}
