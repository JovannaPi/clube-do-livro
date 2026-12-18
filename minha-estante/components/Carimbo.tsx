"use client";

import { useId } from "react";
import type { LucideIcon } from "lucide-react";

export type Forma = "festonado" | "anel" | "pontilhado" | "postal";
export const MES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
export const dataCurta = (iso: string) => `${iso.slice(8, 10)} ${MES[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** Borda de selo com "dentes" em arco (festão). */
function festao(n = 26, R = 56, cx = 60, cy = 60) {
  const pt = (i: number) => [cx + R * Math.sin((2 * Math.PI * i) / n), cy - R * Math.cos((2 * Math.PI * i) / n)];
  const r = (Math.PI * R) / n;
  let d = `M ${pt(0).map(v => v.toFixed(2)).join(" ")}`;
  for (let i = 1; i <= n; i++) d += ` A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${pt(i % n).map(v => v.toFixed(2)).join(" ")}`;
  return d + " Z";
}
const FESTAO = festao();

/** Um carimbo: borda, texto curvo, ícone e data, com tinta levemente irregular. */
export function Carimbo({ s, tamanho = 112, semData = false, forte = false }: { s: { curto: string; cor: string; Icone: LucideIcon; forma: Forma; data?: string | null; centro?: string }; tamanho?: number; semData?: boolean; forte?: boolean }) {
  const { Icone, cor, forma } = s;
  const id = `c${useId().replace(/:/g, "")}`;
  const ganho = !!s.data;
  const k = forte ? 1.7 : 1;
  const papel = forte ? "color-mix(in srgb, var(--paper, #fffcf1) 92%, transparent)" : "color-mix(in srgb, currentColor 7%, transparent)";
  const data = !semData && s.data && /^\d{4}-/.test(s.data) ? s.data : null;
  const tinta = ganho ? "url(#tinta)" : undefined;
  return (
    <svg viewBox="0 0 120 120" width={tamanho} height={tamanho} aria-hidden className="carimbo-svg" focusable="false" style={{ color: ganho ? cor : "var(--ink-soft)" }}>
      <g filter={tinta} opacity={ganho ? 0.95 : 0.5} fill="none" stroke="currentColor" strokeDasharray={ganho ? undefined : "3 4"}>
        {forma === "festonado" && <><path d={FESTAO} strokeWidth={2.4 * k} fill={ganho ? papel : "none"} /><circle cx="60" cy="60" r="39" strokeWidth={1.4 * k} /><circle cx="60" cy="60" r="24" strokeWidth={1 * k} /></>}
        {forma === "anel" && <><circle cx="60" cy="60" r="56" strokeWidth={3.4 * k} fill={ganho ? papel : "none"} /><circle cx="60" cy="60" r="39" strokeWidth={1 * k} /><circle cx="60" cy="60" r="24" strokeWidth={1.2 * k} /></>}
        {forma === "pontilhado" && <><circle cx="60" cy="60" r="55" fill={ganho ? papel : "none"} strokeWidth={5 * k} strokeLinecap="round" strokeDasharray={ganho ? "0.1 7.2" : "0.1 9"} /><circle cx="60" cy="60" r="39" strokeWidth={1.8 * k} /><circle cx="60" cy="60" r="24" strokeWidth={1 * k} /></>}
        {forma === "postal" && <><rect x="7" y="7" width="106" height="106" rx="4" strokeWidth={4.5 * k} strokeLinecap="round" strokeDasharray={ganho ? "0.1 7" : "0.1 9"} /><rect x="15" y="15" width="90" height="90" rx="2" strokeWidth={1.6 * k} /><rect x="20" y="20" width="80" height="80" rx="1" strokeWidth={.8 * k} /></>}

        {forma !== "postal" && <>
          <path id={`${id}-a`} d="M 15 60 A 45 45 0 0 1 105 60" stroke="none" />
          <path id={`${id}-b`} d="M 11 60 A 49 49 0 0 0 109 60" stroke="none" />
          <text fill="currentColor" stroke="none" fontSize={forte ? 11.5 : 9.5} fontWeight="800" letterSpacing={forte ? 2 : 1.6} textAnchor="middle" style={{ fontFamily: "var(--font-sans)" }}><textPath href={`#${id}-a`} startOffset="50%">{s.curto}</textPath></text>
          {data && <text fill="currentColor" stroke="none" fontSize="8.6" fontWeight="800" letterSpacing="1.4" textAnchor="middle" style={{ fontFamily: "var(--font-sans)" }}><textPath href={`#${id}-b`} startOffset="50%">{dataCurta(data)}</textPath></text>}
          {!ganho && <text fill="currentColor" stroke="none" fontSize="8" fontWeight="700" letterSpacing="1.4" textAnchor="middle"><textPath href={`#${id}-b`} startOffset="50%">· · · · ·</textPath></text>}
        </>}
        {forma === "postal" && <>
          <text x="60" y="34" fill="currentColor" stroke="none" fontSize="8.4" fontWeight="800" letterSpacing="1.4" textAnchor="middle" style={{ fontFamily: "var(--font-sans)" }}>{s.curto}</text>
          <text x="60" y="94" fill="currentColor" stroke="none" fontSize="8" fontWeight="800" letterSpacing="1.2" textAnchor="middle" style={{ fontFamily: "var(--font-sans)" }}>{data ? dataCurta(data) : ganho ? "" : "· · · · ·"}</text>
        </>}
        {s.centro ? <text x="60" y="71" fill="currentColor" stroke="none" fontSize="30" fontWeight="700" textAnchor="middle" style={{ fontFamily: "var(--font-hand)" }}>{s.centro}</text> : <Icone x={forma === "postal" ? 42 : 44} y={forma === "postal" ? 42 : 44} width={forma === "postal" ? 36 : 32} height={forma === "postal" ? 36 : 32} strokeWidth={1.6} color="currentColor" strokeDasharray="none" />}
        {forma !== "postal" && <><circle cx="13" cy="60" r="1.6" fill="currentColor" stroke="none" /><circle cx="107" cy="60" r="1.6" fill="currentColor" stroke="none" /></>}
      </g>
    </svg>
  );
}



/** Definição única do filtro de "tinta" usado por todos os carimbos. */
export function TintaDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden focusable="false">
      <filter id="tinta" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" result="d" />
        <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="11" result="m" />
        <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.8" result="falhas" />
        <feComposite in="d" in2="falhas" operator="in" />
      </filter>
    </svg>
  );
}
