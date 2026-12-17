import type { Livro } from "./types";

export const hoje = () => new Date().toISOString().split("T")[0];

export function formatarData(iso?: string) {
  return iso ? iso.split("-").reverse().join("/") : "";
}

export function diasDeLeitura(inicio?: string, fim?: string) {
  if (!inicio || !fim) return null;
  const diff = Math.abs(new Date(fim).getTime() - new Date(inicio).getTime());
  return Math.max(1, Math.ceil(diff / 86_400_000));
}

/** Ano em que o livro foi concluído (data de fim; se faltar, a de cadastro). */
export function anoConclusao(l: Livro): number | null {
  const d = l.dataFim || l.criadoEm;
  return d ? Number(d.slice(0, 4)) : null;
}

/** O Firestore rejeita `undefined`; remove esses campos antes de gravar. */
export function limpar<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

export function unidade(l: Pick<Livro, "tipoProgresso">) {
  return l.tipoProgresso === "capitulos" ? "cap." : "págs";
}

export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function saudacao(d = new Date()) {
  const h = d.getHours();
  return h < 5 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export const normalizar = (s?: string) => (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function lerTags(texto: string): string[] {
  return Array.from(new Set(texto.split(",").map(t => t.trim()).filter(Boolean)));
}

/** Soma `delta` de leitura ao registro do dia (cria ou atualiza). */
export function comRegistro(l: Livro, novoValor: number): Partial<Livro> {
  const antes = l.paginasLidas ?? 0;
  const delta = novoValor - antes;
  const campos: Partial<Livro> = { paginasLidas: novoValor };
  if (delta > 0) {
    const dia = hoje();
    const regs = [...(l.registros ?? [])];
    const i = regs.findIndex(r => r.data === dia);
    if (i >= 0) regs[i] = { data: dia, paginas: regs[i].paginas + delta };
    else regs.push({ data: dia, paginas: delta });
    campos.registros = regs;
  }
  return campos;
}

/** Previsão de término a partir do ritmo dos últimos 14 dias de registro. */
export function previsaoTermino(l: Livro): { dias: number; data: Date } | null {
  if (!l.paginas || l.paginasLidas == null || !l.registros?.length) return null;
  const corte = new Date(); corte.setDate(corte.getDate() - 13);
  const desde = corte.toISOString().split("T")[0];
  const recentes = l.registros.filter(r => r.data >= desde);
  const total = recentes.reduce((s, r) => s + r.paginas, 0);
  if (!total) return null;
  const ritmo = total / 14;
  const falta = l.paginas - l.paginasLidas;
  if (falta <= 0) return null;
  const dias = Math.ceil(falta / ritmo);
  const data = new Date(); data.setDate(data.getDate() + dias);
  return { dias, data };
}
