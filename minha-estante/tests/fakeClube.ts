/* Clube do livro falso para testes (só com ESTANTE_MOCK=1). Os livros "do calendário" vêm de
   localStorage["estante-mock-clube"] = { docs: [...], uid, capitulos: { idDoLivro: n } }; o login é só uma marca. */
import { livroDoClubeParaEstante, type LivroDoClube } from "../lib/clubeMapa";
import type { Livro } from "../lib/types";
import type { EstadoClube } from "../lib/clube";

const CHAVE = "estante-mock-clube";
const LOGIN = "estante-mock-clube-login";
const ouvintes = new Set<() => void>();

function estado(): EstadoClube {
  const email = localStorage.getItem(LOGIN);
  if (!email) return { situacao: "desconectado", livros: [] };
  const base = JSON.parse(localStorage.getItem(CHAVE) || "{}") as { docs?: LivroDoClube[]; uid?: string; capitulos?: Record<string, number> };
  const livros = (base.docs ?? []).map(d => livroDoClubeParaEstante(d, base.uid ?? "eu", base.capitulos?.[d.id] ?? 0)).filter((l): l is Livro => !!l);
  return { situacao: "conectado", email, livros };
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
export type { EstadoClube };
