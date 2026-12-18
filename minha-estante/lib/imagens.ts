import type { Livro } from "./types";
import { corDoLivro, GENERO_CORES } from "./theme";
import { fmtNota, formatarData, resumoDoAno } from "./utils";

/** Desenho de imagens para compartilhar, em canvas (sem dependências). */

const MARFIM = "#f6f0e2", TINTA = "#26232f", SUAVE = "#6a6577", ROSA = "#a63d5a";

function fonte(peso: number, px: number, familia: "mao" | "serif" | "sans") {
  const css = getComputedStyle(document.documentElement);
  const f = (css.getPropertyValue(familia === "mao" ? "--f-hand" : familia === "serif" ? "--f-serif" : "--f-sans") || "").trim();
  return `${peso} ${px}px ${f || (familia === "serif" ? "Georgia, serif" : "sans-serif")}`;
}
async function prepararFontes() {
  try {
    await Promise.all([fonte(700, 40, "mao"), fonte(400, 30, "serif"), fonte(700, 20, "sans")].map(f => document.fonts.load(f)));
    await document.fonts.ready;
  } catch { /* usa a fonte reserva */ }
}

export function carregarImagem(url: string, ms = 4000): Promise<HTMLImageElement | null> {
  return new Promise(res => {
    const img = new Image(); img.crossOrigin = "anonymous";
    const t = setTimeout(() => res(null), ms);
    img.onload = () => { clearTimeout(t); res(img); };
    img.onerror = () => { clearTimeout(t); res(null); };
    img.src = url;
  });
}

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const linhas: string[] = []; let atual = "";
  for (const p of texto.split(/\s+/)) {
    const t = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(t).width > largura && atual) { linhas.push(atual); atual = p; } else atual = t;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function moldura(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = MARFIM; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = TINTA; ctx.lineWidth = 5; ctx.strokeRect(46, 46, w - 92, h - 92);
  ctx.lineWidth = 2; ctx.strokeRect(62, 62, w - 124, h - 124);
}
function espacado(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, esp: number) {
  const larg = [...t].reduce((s, c) => s + ctx.measureText(c).width + esp, -esp);
  let cx = x - larg / 2; ctx.textAlign = "left";
  for (const c of t) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + esp; }
  ctx.textAlign = "center";
}
async function selo(ctx: CanvasRenderingContext2D, w: number, y: number) {
  const img = await carregarImagem("/ex-libris.webp");
  if (img) { const s = 120; ctx.globalAlpha = .9; ctx.drawImage(img, w / 2 - s / 2, y, s, s); ctx.globalAlpha = 1; }
}

/** Capa: a original (se carregar) ou capa de tecido com etiqueta. */
export async function desenharCapa(ctx: CanvasRenderingContext2D, l: Livro, x: number, y: number, w: number, h: number) {
  const img = l.capaUrl ? await carregarImagem(l.capaUrl) : null;
  ctx.save(); ctx.shadowColor = "rgba(38,35,47,.35)"; ctx.shadowBlur = w * .06; ctx.shadowOffsetY = w * .03;
  if (img) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    const cor = corDoLivro(l.titulo, l.genero);
    ctx.fillStyle = cor; ctx.fillRect(x, y, w, h);
    ctx.shadowColor = "transparent";
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(0,0,0,.22)");
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(x, y, w * .06, h);
    ctx.setLineDash([w * .03, w * .02]); ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 2; ctx.strokeRect(x + w * .1, y + w * .05, w * .85, h - w * .1); ctx.setLineDash([]);
    const ex = x + w * .16, ew = w * .72;
    ctx.font = fonte(700, Math.round(w * .13), "mao");
    const linhas = quebrar(ctx, l.titulo, ew - w * .1);
    const alt = linhas.length * w * .13 + w * .2 + (l.autor ? w * .09 : 0);
    const ey = y + h / 2 - alt / 2;
    ctx.fillStyle = "#fffcf1"; ctx.fillRect(ex, ey, ew, alt);
    ctx.fillStyle = TINTA; ctx.textAlign = "center";
    linhas.forEach((ln, i) => ctx.fillText(ln, ex + ew / 2, ey + w * .15 + i * w * .13));
    if (l.autor) { ctx.font = fonte(700, Math.round(w * .055), "sans"); ctx.fillStyle = SUAVE; ctx.fillText(l.autor.toUpperCase(), ex + ew / 2, ey + alt - w * .05); }
  }
  ctx.restore();
}

/** Cartão para compartilhar: capa, título, nota, frase e selo "ex-libris". */
export async function cartaoDoLivro(l: Livro, frase?: string): Promise<HTMLCanvasElement> {
  await prepararFontes();
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d")!; moldura(ctx, W, H);
  ctx.textAlign = "center"; ctx.fillStyle = TINTA;
  ctx.font = fonte(400, 46, "serif"); espacado(ctx, "EX LIBRIS", W / 2, 165, 14);
  ctx.fillStyle = SUAVE; ctx.fillRect(W / 2 - 200, 192, 400, 2);
  const cw = frase ? 330 : 420, ch = cw * 1.5, cy = 240;
  await desenharCapa(ctx, l, W / 2 - cw / 2, cy, cw, ch);
  if (l.status === "lido") {
    ctx.save(); ctx.translate(W / 2 + cw / 2 - 20, cy + ch - 50); ctx.rotate(-.21);
    ctx.strokeStyle = "#c0392b"; ctx.fillStyle = "#c0392b"; ctx.lineWidth = 6; ctx.strokeRect(-95, -42, 190, 84); ctx.lineWidth = 2; ctx.strokeRect(-104, -51, 208, 102);
    ctx.font = fonte(700, 44, "sans"); ctx.fillText("LIDO", 0, 4);
    ctx.font = fonte(700, 18, "sans"); ctx.fillText((formatarData(l.dataFim) || "").toUpperCase(), 0, 30); ctx.restore();
  }
  let y = cy + ch + 80;
  ctx.fillStyle = TINTA; ctx.font = fonte(700, 74, "mao");
  for (const ln of quebrar(ctx, l.titulo, W - 220).slice(0, 2)) { ctx.fillText(ln, W / 2, y); y += 72; }
  if (l.autor) { ctx.font = fonte(700, 26, "sans"); ctx.fillStyle = SUAVE; ctx.fillText(l.autor.toUpperCase(), W / 2, y - 6); y += 38; }
  if (l.nota) { ctx.font = fonte(700, 52, "mao"); ctx.fillStyle = ROSA; ctx.fillText(`${fmtNota(l.nota)}/10`, W / 2, y + 10); y += 58; }
  if (frase) {
    ctx.fillStyle = TINTA; ctx.font = `italic ${fonte(400, 36, "serif")}`;
    const linhas = quebrar(ctx, `“${frase}”`, W - 260).slice(0, 5);
    y += 20; linhas.forEach((ln, i) => ctx.fillText(ln, W / 2, y + i * 50));
  }
  await selo(ctx, W, H - 220);
  ctx.fillStyle = SUAVE; ctx.font = fonte(700, 22, "mao"); ctx.fillText("Minha Estante", W / 2, H - 82);
  return c;
}

/** Estante do ano: uma lombada por livro lido, na cor do gênero. */
export async function estanteDoAnoImagem(livros: Livro[], ano: number): Promise<HTMLCanvasElement> {
  await prepararFontes();
  const lidos = resumoDoAno(livros, ano).lidos.sort((a, b) => (a.dataFim ?? "").localeCompare(b.dataFim ?? ""));
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d")!; moldura(ctx, W, H);
  ctx.textAlign = "center"; ctx.fillStyle = TINTA;
  ctx.font = fonte(400, 40, "serif"); espacado(ctx, "EX LIBRIS", W / 2, 150, 12);
  ctx.font = fonte(700, 110, "mao"); ctx.fillText(`Meu ${ano} em livros`, W / 2, 275);
  ctx.font = fonte(700, 30, "sans"); ctx.fillStyle = SUAVE; ctx.fillText(`${lidos.length} ${lidos.length === 1 ? "livro lido" : "livros lidos"}`, W / 2, 330);
  const porLinha = 11, areaX = 110, areaW = W - 220, larg = areaW / porLinha;
  const linhas = Math.max(1, Math.ceil(lidos.length / porLinha)), alturaLinha = Math.min(300, (H - 520) / Math.min(linhas, 4));
  const topo = 400 + (H - 660 - Math.min(linhas, 4) * alturaLinha) / 2;
  lidos.slice(0, porLinha * 4).forEach((l, i) => {
    const r = Math.floor(i / porLinha), k = i % porLinha;
    const baseY = topo + (r + 1) * alturaLinha - 30;
    const hb = Math.round(alturaLinha * (.62 + (((l.paginas ?? 250) % 200) / 200) * .3)), wb = larg - 6;
    const x = areaX + k * larg + 3;
    const cor = (l.genero && GENERO_CORES[l.genero]) || corDoLivro(l.titulo, l.genero);
    ctx.fillStyle = cor; ctx.fillRect(x, baseY - hb, wb, hb);
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x, baseY - hb + 14, wb, 4); ctx.fillRect(x, baseY - 18, wb, 4);
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(x + wb - 5, baseY - hb, 5, hb);
  });
  for (let r = 0; r < Math.min(linhas, 4); r++) {
    const y = topo + (r + 1) * alturaLinha - 30;
    const g = ctx.createLinearGradient(0, y, 0, y + 18); g.addColorStop(0, "#9a6a45"); g.addColorStop(1, "#74492c");
    ctx.fillStyle = g; ctx.fillRect(areaX - 20, y, areaW + 40, 18);
  }
  await selo(ctx, W, H - 220);
  ctx.fillStyle = SUAVE; ctx.font = fonte(700, 22, "mao"); ctx.textAlign = "center"; ctx.fillText("Minha Estante", W / 2, H - 82);
  return c;
}

export function baixarCanvas(c: HTMLCanvasElement, nome: string) {
  c.toBlob(b => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, "image/png");
}
export async function compartilharCanvas(c: HTMLCanvasElement, nome: string, texto: string) {
  const blob: Blob | null = await new Promise(r => c.toBlob(r, "image/png"));
  if (!blob) return false;
  const arquivo = new File([blob], nome, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [arquivo] })) { try { await nav.share({ files: [arquivo], text: texto }); return true; } catch { return false; } }
  return false;
}
