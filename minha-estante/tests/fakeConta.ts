/* Login falso para testes (só com ESTANTE_MOCK=1). Por padrão a pessoa já está logada;
   localStorage["estante-mock-conta"] = "deslogada" mostra a tela de entrada. A senha certa é "certa". */
import type { Conta } from "../lib/conta";

const CHAVE = "estante-mock-conta";
const ouvintes = new Set<() => void>();
const atual = (): Conta | null => (localStorage.getItem(CHAVE) === "deslogada" ? null : { uid: "eu", email: "teste@exemplo.com" });
const avisar = () => ouvintes.forEach(f => f());

export function ouvirConta(cb: (c: Conta | null) => void) {
  const f = () => cb(atual());
  ouvintes.add(f); f();
  return () => { ouvintes.delete(f); };
}
export async function entrarNaConta(_email: string, senha: string) {
  if (senha !== "certa") throw new Error("E-mail ou senha não conferem.");
  localStorage.removeItem(CHAVE); avisar();
}
export async function sairDaConta() { localStorage.setItem(CHAVE, "deslogada"); avisar(); }
