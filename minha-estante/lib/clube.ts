import { initializeApp, getApps } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, type Auth } from "firebase/auth";
import { collection, getFirestore, onSnapshot, type Unsubscribe } from "firebase/firestore";
import type { Livro } from "./types";
import { livroDoClubeParaEstante, type LivroDoClube } from "./clubeMapa";

/**
 * Ligação SOMENTE LEITURA com o clube do livro do calendário (outro projeto Firebase,
 * com login próprio). A estante só lê; nada é escrito lá.
 */
export type EstadoClube = { situacao: "carregando" | "desconectado" | "conectado"; email?: string; livros: Livro[]; erro?: string };

const config = {
  apiKey: "AIzaSyDtwltPWQmwvcAMG9kU5t46a7PId4GgqbE",
  authDomain: "calendario-3b725.firebaseapp.com",
  projectId: "calendario-3b725",
  storageBucket: "calendario-3b725.firebasestorage.app",
  messagingSenderId: "492897906274",
  appId: "1:492897906274:web:ab44cf81ac1098593d2b3b",
};

function app() {
  return getApps().find(a => a.name === "clube") ?? initializeApp(config, "clube");
}
const auth = (): Auth => getAuth(app());

export function ouvirClube(cb: (e: EstadoClube) => void): () => void {
  let parar: Unsubscribe[] = [];
  const limpar = () => { parar.forEach(u => u()); parar = []; };
  const sair = onAuthStateChanged(auth(), user => {
    limpar();
    if (!user) { cb({ situacao: "desconectado", livros: [] }); return; }
    const db = getFirestore(app());
    const docs = new Map<string, LivroDoClube>();
    const caps = new Map<string, number>();
    const capsUnsub = new Map<string, Unsubscribe>();
    const emitir = () => cb({ situacao: "conectado", email: user.email ?? undefined, livros: [...docs.values()].map(d => livroDoClubeParaEstante(d, user.uid, caps.get(d.id) ?? 0)).filter((l): l is Livro => !!l) });
    parar.push(onSnapshot(collection(db, "livros"), snap => {
      docs.clear();
      snap.docs.forEach(d => docs.set(d.id, { id: d.id, ...(d.data() as object) } as LivroDoClube));
      // progresso por capítulo só dos livros que estou lendo agora
      const lendo = new Set([...docs.values()].filter(d => d.status === "lendo" && d.leitorAtualUid === user.uid).map(d => d.id));
      capsUnsub.forEach((u, id) => { if (!lendo.has(id)) { u(); capsUnsub.delete(id); caps.delete(id); } });
      lendo.forEach(id => {
        if (capsUnsub.has(id)) return;
        capsUnsub.set(id, onSnapshot(collection(db, "livros", id, "capitulos"), cs => {
          caps.set(id, cs.docs.filter(c => {
            const e = (c.data() as { entradas?: Record<string, { teoriaEnviada?: boolean; impressao?: string; frase?: string; emocoes?: string[] }> }).entradas?.[user.uid];
            return !!e && !!(e.teoriaEnviada || e.impressao || e.frase || e.emocoes?.length);
          }).length);
          emitir();
        }, () => {}));
      });
      emitir();
    }, () => cb({ situacao: "conectado", email: user.email ?? undefined, livros: [], erro: "Não consegui ler o clube agora." })));
    parar.push(() => capsUnsub.forEach(u => u()));
  });
  return () => { sair(); limpar(); };
}

export async function entrarNoClube(email: string, senha: string) {
  try { await signInWithEmailAndPassword(auth(), email.trim(), senha); }
  catch (e) {
    const c = (e as { code?: string }).code ?? "";
    throw new Error(/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c) ? "E-mail ou senha do calendário não conferem." : /network/.test(c) ? "Sem conexão. Tente de novo." : "Não consegui entrar no clube agora.");
  }
}
export const sairDoClube = () => signOut(auth());
