"use client";

import { createContext, useContext } from "react";
import type { Humor } from "@/lib/utils";
import type { CSSProperties } from "react";

/** O humor do gato vem do histórico de leitura (ver `humorDoGato`). */
export const HumorGato = createContext<Humor>("dormindo");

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
export function Gato({ largura = 220, estilo, humor }: { largura?: number; estilo?: CSSProperties; humor?: Humor }) {
  const h = humor ?? useContext(HumorGato);
  return (
    <svg className="gato" width={largura} viewBox="0 0 240 150" role="img" aria-label={h === "alerta" ? "Gato preto com um olho aberto sobre uma pilha de livros" : "Gato preto dormindo sobre uma pilha de livros"} style={estilo}>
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
          {h === "alerta"
            ? <><path d="M57 72 Q62 76 67 72" /><ellipse cx="78" cy="72" rx="4.5" ry="3.6" fill="var(--paper)" stroke="none" /><ellipse cx="79" cy="72.4" rx="1.6" ry="2.4" fill="var(--ink)" stroke="none" /></>
            : <path d="M57 72 Q62 76 67 72 M73 72 Q78 76 83 72" />}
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

/** Cabeça do gato para o logo; acorda junto com o gato grande. */
export function GatoCabeca({ tamanho = 26 }: { tamanho?: number }) {
  const acordado = useContext(HumorGato) === "alerta"; // leu hoje: olhos abertos e sorriso; senão, dormindo
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 26 26" aria-hidden>
      <path d="M4 12 L5 2 L11 7 Q13 6.5 15 7 L21 2 L22 12 Q23 20 13 22 Q3 20 4 12Z" fill="#26232f" />
      {acordado ? (
        <>
          <ellipse cx="9.6" cy="13" rx="2" ry="2.1" fill="#f6f0e2" /><ellipse cx="16.4" cy="13" rx="2" ry="2.1" fill="#f6f0e2" />
          <ellipse cx="9.9" cy="13.2" rx=".8" ry="1.3" fill="#26232f" /><ellipse cx="16.7" cy="13.2" rx=".8" ry="1.3" fill="#26232f" />
          <path d="M11.4 17.2 Q13 18.8 14.6 17.2" stroke="#f6f0e2" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M8.5 13.5 Q10 15 11.5 13.5 M14.5 13.5 Q16 15 17.5 13.5" stroke="#f6f0e2" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <path d="M22.6 3.4 h2.6 l-2.6 2.8 h2.6" stroke="#26232f" strokeWidth=".8" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".7" />
        </>
      )}
    </svg>
  );
}

/** Gato espiando por cima de um livro aberto (modo leitura). */
export function GatoLendo({ largura = 150 }: { largura?: number }) {
  return (
    <svg className="gato" width={largura} viewBox="0 0 160 100" role="img" aria-label="Gato preto lendo um livro" style={{ color: "var(--ink)" }}>
      <defs><Rabisco id="rab-lendo" /></defs>
      <g filter="url(#rab-lendo)" strokeLinecap="round" strokeLinejoin="round">
        <g fill="var(--ink)">
          <path d="M52 56 L54 24 L70 40 Q80 37 90 40 L106 24 L108 56 Q112 76 80 78 Q48 76 52 56Z" />
        </g>
        <g fill="var(--paper)"><ellipse cx="68" cy="52" rx="6" ry="5.5" /><ellipse cx="92" cy="52" rx="6" ry="5.5" /></g>
        <g fill="var(--ink)"><ellipse cx="69" cy="55" rx="2.4" ry="3" /><ellipse cx="93" cy="55" rx="2.4" ry="3" /></g>
        <path d="M77 62 L83 62 L80 66Z" fill="var(--w-rose)" />
        <g stroke="var(--paper)" strokeWidth="1" opacity=".7"><path d="M50 62 L36 59 M50 66 L38 70 M110 62 L124 59 M110 66 L122 70" /></g>
        <g stroke="var(--ink)" strokeWidth="2.2" fill="var(--paper)">
          <path d="M16 96 Q48 84 80 94 Q112 84 144 96 L144 74 Q112 64 80 74 Q48 64 16 74Z" />
          <path d="M80 74 V94" />
          <path d="M26 80 Q50 74 72 82 M26 86 Q50 80 72 88 M88 82 Q110 74 134 80 M88 88 Q110 80 134 86" strokeWidth="1" opacity=".5" />
        </g>
      </g>
    </svg>
  );
}
