import { db } from "@/lib/firebase";
import { addDoc, collection, deleteDoc, deleteField, doc, setDoc, updateDoc } from "firebase/firestore";
import type { Frase, Livro, Meta, Status } from "./types";
import { comRegistro, hoje, limpar } from "./utils";

const LIVROS = "estante_livros";
const FRASES = "estante_frases";

/** `undefined` vira remoção do campo (o Firestore rejeita undefined). */
function paraUpdate(campos: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, v === undefined ? deleteField() : v]));
}

export async function criarLivro(dados: Partial<Livro>) {
  const status = dados.status ?? "quero_ler";
  await addDoc(collection(db, LIVROS), limpar({
    ...dados,
    status,
    dataInicio: dados.dataInicio ?? (status !== "quero_ler" ? hoje() : undefined),
    dataFim: dados.dataFim ?? (status === "lido" ? hoje() : undefined),
    paginasLidas: status === "lido" ? dados.paginas : dados.paginasLidas,
    criadoEm: new Date().toISOString(),
  }));
}

export async function atualizarLivro(id: string, campos: Partial<Livro>) {
  const { id: _ignorado, ...resto } = campos as Livro;
  await updateDoc(doc(db, LIVROS, id), paraUpdate(resto));
}

export async function excluirLivro(id: string) {
  await deleteDoc(doc(db, LIVROS, id));
}

export async function mudarStatus(l: Livro, status: Status) {
  const up: Partial<Livro> = { status };
  if (status !== "quero_ler" && !l.dataInicio) up.dataInicio = hoje();
  if (status === "lido") {
    if (!l.dataFim) up.dataFim = hoje();
    if (l.paginas) Object.assign(up, comRegistro(l, l.paginas));
  }
  await atualizarLivro(l.id, up);
}

/** Atualiza o progresso e registra no histórico a leitura do dia. */
export async function registrarProgresso(l: Livro, novoValor: number) {
  const max = l.paginas ?? Infinity;
  const v = Math.min(max, Math.max(0, Math.round(novoValor) || 0));
  await atualizarLivro(l.id, comRegistro(l, v));
}

export async function criarFrase(f: Pick<Frase, "texto" | "livro" | "autor">) {
  await addDoc(collection(db, FRASES), limpar({ ...f, criadoEm: new Date().toISOString() }));
}
export async function excluirFrase(id: string) {
  await deleteDoc(doc(db, FRASES, id));
}

export async function salvarMeta(m: Meta) {
  await setDoc(doc(db, "estante_config", "meta"), m);
}
