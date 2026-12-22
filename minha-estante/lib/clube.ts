import { initializeApp, getApps } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, type Auth } from "firebase/auth";
import { addDoc, collection, collectionGroup, doc, getDoc, getFirestore, onSnapshot, setDoc, type Unsubscribe } from "firebase/firestore";
import type { Frase, Livro } from "./types";
import { PREFIXO_CLUBE, capituloFeito, entradaDoCapitulo, livroDoClubeParaEstante, type LivroDoClube } from "./clubeMapa";

/**
 * Ligação com o clube do livro do calendário (outro projeto Firebase, com login próprio).
 * A estante lê tudo e só escreve o diário do capítulo da própria pessoa, no mesmo formato do calendário.
 */
export type EstadoClube = { situacao: "carregando" | "desconectado" | "conectado"; email?: string; livros: Livro[]; frases?: Frase[]; erro?: string };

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
    const frasesCap = new Map<string, { livroId: string; cap: string; texto: string }>(); // a frase favorita que escrevi em cada capítulo
    const frasesDoClube = (): Frase[] => [...frasesCap.values()].map(f => ({ id: `${PREFIXO_CLUBE}${f.livroId}:${f.cap}`, texto: f.texto, livro: docs.get(f.livroId)?.titulo ?? "", autor: docs.get(f.livroId)?.autor, capitulo: Number(f.cap) || undefined, origem: "clube" as const, criadoEm: "" })).filter(f => f.livro).sort((a, b) => a.livro.localeCompare(b.livro, "pt-BR") || (a.capitulo ?? 0) - (b.capitulo ?? 0));
    const emitir = () => cb({ situacao: "conectado", email: user.email ?? undefined, frases: frasesDoClube(), livros: [...docs.values()].map(d => livroDoClubeParaEstante(d, user.uid, caps.get(d.id) ?? 0)).filter((l): l is Livro => !!l) });
    parar.push(onSnapshot(collection(db, "livros"), snap => {
      docs.clear();
      snap.docs.forEach(d => docs.set(d.id, { id: d.id, ...(d.data() as object) } as LivroDoClube));
      // progresso por capítulo só dos livros que estou lendo agora
      const lendo = new Set([...docs.values()].filter(d => d.status === "lendo" && d.leitorAtualUid === user.uid).map(d => d.id));
      capsUnsub.forEach((u, id) => { if (!lendo.has(id)) { u(); capsUnsub.delete(id); caps.delete(id); } });
      lendo.forEach(id => {
        if (capsUnsub.has(id)) return;
        capsUnsub.set(id, onSnapshot(collection(db, "livros", id, "capitulos"), cs => {
          caps.set(id, cs.docs.filter(c => capituloFeito(c.data() as Record<string, unknown>, user.uid)).length);
          emitir();
        }, () => {}));
      });
      emitir();
    }, () => cb({ situacao: "conectado", email: user.email ?? undefined, livros: [], erro: "Não consegui ler o clube agora." })));
    parar.push(onSnapshot(collectionGroup(db, "capitulos"), snap => {
      frasesCap.clear();
      snap.docs.forEach(d => {
        const livroId = d.ref.parent.parent?.id;
        const texto = (entradaDoCapitulo(d.data() as Record<string, unknown>, user.uid)?.frase ?? "").trim();
        if (livroId && texto) frasesCap.set(d.ref.path, { livroId, cap: d.id, texto });
      });
      emitir();
    }, () => {}));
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

export type DiarioCapitulo = { impressao: string; emocoes: string[]; frase: string };
const idDoClube = (id: string) => id.replace(/^clube:/, "");

/** O que eu já escrevi neste capítulo no clube (para continuar de onde parei). */
export async function lerDiarioClube(livroId: string, cap: number): Promise<DiarioCapitulo> {
  const uid = auth().currentUser?.uid;
  const vazio = { impressao: "", emocoes: [], frase: "" };
  if (!uid) return vazio;
  const snap = await getDoc(doc(getFirestore(app()), "livros", idDoClube(livroId), "capitulos", String(cap)));
  const e = snap.exists() ? entradaDoCapitulo(snap.data() as Record<string, unknown>, uid) : undefined;
  return { impressao: e?.impressao ?? "", emocoes: e?.emocoes ?? [], frase: e?.frase ?? "" };
}

/** Salva o diário do capítulo como o calendário faz (entradas → meu uid), sem apagar o resto do capítulo. */
export async function salvarDiarioClube(livroId: string, titulo: string, cap: number, d: DiarioCapitulo) {
  const user = auth().currentUser;
  if (!user) throw new Error("Conecte ao clube do livro primeiro.");
  const db = getFirestore(app());
  const eu = await getDoc(doc(db, "users", user.uid)).catch(() => null);
  const name = (eu?.exists() ? (eu.data() as { name?: string }).name : undefined) ?? user.email ?? "";
  const id = idDoClube(livroId);
  await setDoc(doc(db, "livros", id, "capitulos", String(cap)), {
    numero: cap,
    entradas: { [user.uid]: { impressao: d.impressao, emocoes: d.emocoes, frase: d.frase, name } },
  }, { merge: true });
  await addDoc(collection(db, "atividades"), { tipo: "diario", uid: user.uid, name, livroId: id, livroTitulo: titulo, capitulo: cap, createdAt: Date.now() });
}
