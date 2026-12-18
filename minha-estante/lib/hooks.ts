import { useEffect, useRef, useState } from "react";

export function useEscape(ativo: boolean, fn: () => void) {
  useEffect(() => {
    if (!ativo) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && fn();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [ativo, fn]);
}

export function reduzMovimento() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Anima um número de 0 até `alvo` (instantâneo com movimento reduzido). */
export function useContagem(alvo: number, ms = 700) {
  const [v, setV] = useState(0);
  const ant = useRef(0);
  useEffect(() => {
    if (reduzMovimento()) { setV(alvo); ant.current = alvo; return; }
    const ini = ant.current, t0 = performance.now();
    let raf = 0;
    const passo = (t: number) => {
      const p = Math.min((t - t0) / ms, 1);
      const e = 1 - Math.pow(1 - p, 3);
      setV(Math.round(ini + (alvo - ini) * e));
      if (p < 1) raf = requestAnimationFrame(passo); else ant.current = alvo;
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [alvo, ms]);
  return v;
}

/** Inclinação 3D sutil seguindo o mouse; passe `props` ao elemento. */
export function useTilt(max = 8) {
  const ref = useRef<HTMLDivElement>(null);
  const props = {
    ref,
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse" || reduzMovimento() || !ref.current) return;
      const r = ref.current.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      ref.current.style.setProperty("--ry", `${x * max * 2}deg`);
      ref.current.style.setProperty("--rx", `${-y * max * 2}deg`);
    },
    onPointerLeave: () => {
      ref.current?.style.setProperty("--ry", "0deg");
      ref.current?.style.setProperty("--rx", "0deg");
    },
  };
  return props;
}

/** Quantos itens de largura `itemW` cabem no elemento observado. */
export function useCabem(itemW: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(12);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setN(Math.max(3, Math.floor(e.contentRect.width / itemW))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [itemW]);
  return [ref, n] as const;
}

/** Largura útil (px) de um elemento, atualizada ao redimensionar. */
export function useLargura() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}
