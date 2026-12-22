/* Clube do livro falso para testes (só com ESTANTE_MOCK=1). Os livros "do calendário" vêm de
   localStorage["estante-mock-clube"] = { docs: [...], uid, capitulos: { idDoLivro: n } }; o login é só uma marca. */
import { livroDoClubeParaEstante, type LivroDoClube } from "../lib/clubeMapa";
import type { Frase, Livro } from "../lib/types";
import type { DiarioCapitulo, EstadoClube } from "../lib/clube";

const CHAVE = "estante-mock-clube";
const LOGIN = "estante-mock-clube-login";
const DIARIO = "estante-mock-clube-diario";
const diarios = (): Record<string, DiarioCapitulo> => JSON.parse(localStorage.getItem(DIARIO) || "{}");
const ouvintes = new Set<() => void>();

function estado(): EstadoClube {
  const email = localStorage.getItem(LOGIN);
  if (!email) return { situacao: "desconectado", livros: [] };
  const base = JSON.parse(localStorage.getItem(CHAVE) || "{}") as { docs?: LivroDoClube[]; uid?: string; capitulos?: Record<string, number> };
  const livros = (base.docs ?? []).map(d => livroDoClubeParaEstante(d, base.uid ?? "eu", (base.capitulos?.[d.id] ?? 0) + Object.keys(diarios()).filter(k => k.startsWith(d.id + ":")).length)).filter((l): l is Livro => !!l);
  const titulo = (id: string) => (base.docs ?? []).find(d => d.id === id);
  const frases: Frase[] = [
    ...((base as { frases?: { livroId: string; cap: number; texto: string }[] }).frases ?? []),
    ...Object.entries(diarios()).filter(([, d]) => d.frase?.trim()).map(([k, d]) => { const [livroId, cap] = k.split(":"); return { livroId, cap: Number(cap), texto: d.frase }; }),
  ].filter(f => titulo(f.livroId)).map(f => ({ id: `clube:${f.livroId}:${f.cap}`, texto: f.texto.trim(), livro: titulo(f.livroId)!.titulo ?? "", autor: titulo(f.livroId)!.autor, capitulo: f.cap, origem: "clube" as const, criadoEm: "" }));
  return { situacao: "conectado", email, livros, frases };
}
export function ouvirClube(cb: (e: EstadoClube) => void) {
  const f = () => cb(estado());
  ouvintes.add(f); f();
  return () => { ouvintes.delete(f); };
}
export async function entrarNoClube(email: string, senha: string) {
  if (senha === "errada") throw new Error("E-mail ou senha do calendário não conferem.");
  localStorage.setItem(LOGIN, email); ouvintes.forEach(f => f());
}
export async function sairDoClube() { localStorage.removeItem(LOGIN); ouvintes.forEach(f => f()); }
export async function lerDiarioClube(livroId: string, cap: number): Promise<DiarioCapitulo> {
  return diarios()[`${livroId.replace(/^clube:/, "")}:${cap}`] ?? { impressao: "", emocoes: [], frase: "" };
}
export async function salvarDiarioClube(livroId: string, _titulo: string, cap: number, d: DiarioCapitulo) {
  const todos = diarios(); todos[`${livroId.replace(/^clube:/, "")}:${cap}`] = d;
  localStorage.setItem(DIARIO, JSON.stringify(todos)); ouvintes.forEach(f => f());
}
export type { DiarioCapitulo, EstadoClube };
