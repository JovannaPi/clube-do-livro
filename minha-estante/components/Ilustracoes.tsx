"use client";

import { createContext, useContext } from "react";
import type { CSSProperties } from "react";
import type { Humor } from "@/lib/utils";

/** O humor do gato vem do histórico de leitura (ver `humorDoGato`): acordado só se leu hoje. */
export const HumorGato = createContext<Humor>("dormindo");

/** Mascote das telas vazias: gato sobre os livros, dormindo; pisca se você leu hoje. */
export function Gato({ largura = 220, estilo, humor }: { largura?: number; estilo?: CSSProperties; humor?: Humor }) {
  const h = humor ?? useContext(HumorGato);
  const acordado = h === "alerta";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="gato" src={acordado ? "/gatos/livros-piscando.webp" : "/gatos/livros-dormindo.webp"} width={largura} alt={acordado ? "Gato preto piscando sobre uma pilha de livros" : "Gato preto dormindo sobre uma pilha de livros"} style={estilo} />
  );
}

const Estrela = ({ x, y, r = 5 }: { x: number; y: number; r?: number }) => (
  <path d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`} fill="currentColor" />
);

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

/** Cabeça do gato para o logo: dormindo, ou acordada se você leu hoje. */
export function GatoCabeca({ tamanho = 40 }: { tamanho?: number }) {
  const acordado = useContext(HumorGato) === "alerta";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="gato-cabeca" src={acordado ? "/gatos/cabeca-acordado.webp" : "/gatos/cabeca-dormindo.webp"} width={tamanho} height={tamanho} alt="" aria-hidden />
  );
}

/** Gato espiando por cima de um livro aberto (modo leitura). */
export function GatoLendo({ largura = 150 }: { largura?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="gato" src="/gatos/lendo.webp" width={largura} alt="Gato preto lendo um livro" />;
}
