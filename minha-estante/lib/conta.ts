import app from "@/lib/firebase";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";

/** Login da própria estante (e-mail e senha do Firebase). Só a dona da conta lê e escreve os livros. */
export type Conta = { uid: string; email: string | null };

export function ouvirConta(cb: (c: Conta | null) => void): () => void {
  return onAuthStateChanged(getAuth(app), u => cb(u ? { uid: u.uid, email: u.email } : null));
}

export async function entrarNaConta(email: string, senha: string) {
  try { await signInWithEmailAndPassword(getAuth(app), email.trim(), senha); }
  catch (e) {
    const c = (e as { code?: string }).code ?? "";
    throw new Error(
      /invalid-credential|wrong-password|user-not-found|invalid-email/.test(c) ? "E-mail ou senha não conferem."
      : /operation-not-allowed/.test(c) ? "O login por e-mail ainda não foi ativado no Firebase."
      : /too-many-requests/.test(c) ? "Muitas tentativas. Espere um pouco e tente de novo."
      : /network/.test(c) ? "Sem conexão. Tente de novo."
      : "Não consegui entrar agora.");
  }
}

export const sairDaConta = () => signOut(getAuth(app));
