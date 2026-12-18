"use client";

import { useEffect, useState } from "react";

const cache = new Map<string, string | null>();
const pendentes = new Map<string, Promise<string | null>>();

/** Cor predominante (e viva) de uma imagem de capa; `null` se a imagem não puder ser lida. */
function extrair(url: string): Promise<string | null> {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const fim = (v: string | null) => { clearTimeout(t); resolve(v); };
    const t = setTimeout(() => fim(null), 8000);
    img.onerror = () => fim(null);
    img.onload = () => {
      try {
        const N = 32, c = document.createElement("canvas"); c.width = c.height = N;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return fim(null);
        ctx.drawImage(img, 0, 0, N, N);
        const { data } = ctx.getImageData(0, 0, N, N);
        let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 200) continue;
          const mx = Math.max(data[i], data[i + 1], data[i + 2]), mn = Math.min(data[i], data[i + 1], data[i + 2]);
          if (mx > 238 || mx < 30) continue; // ignora fundo branco e preto
          const sat = mx ? (mx - mn) / mx : 0;
          const peso = 0.05 + sat * sat;
          r += data[i] * peso; g += data[i + 1] * peso; b += data[i + 2] * peso; w += peso;
        }
        if (w < 0.5) return fim(null);
        r /= w; g /= w; b /= w;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const k = lum > 150 ? 150 / lum : 0.92; // lombadas ficam um pouco mais fechadas que a capa
        fim(`rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`);
      } catch { fim(null); }
    };
    img.src = url;
  });
}

/** Cor da capa de um livro com imagem; `null` enquanto carrega ou quando não há (usa-se a cor do tema). */
export function useCorDaCapa(url?: string): string | null {
  const [cor, setCor] = useState<string | null>(url ? cache.get(url) ?? null : null);
  useEffect(() => {
    if (!url) { setCor(null); return; }
    if (cache.has(url)) { setCor(cache.get(url) ?? null); return; }
    let vivo = true;
    let p = pendentes.get(url);
    if (!p) { p = extrair(url).then(v => { cache.set(url, v); pendentes.delete(url); return v; }); pendentes.set(url, p); }
    p.then(v => { if (vivo) setCor(v); });
    return () => { vivo = false; };
  }, [url]);
  return cor;
}
