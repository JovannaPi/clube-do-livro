import { db } from "@/lib/firebase";
import { addDoc, collection, deleteDoc, deleteField, doc, setDoc, updateDoc } from "firebase/firestore";
import type { Colecao, Frase, Livro, Meta, Status } from "./types";
import { comRegistro, hoje, limpar } from "./utils";
import { PREFIXO_CLUBE, veioDoClube } from "./clubeMapa";

const LIVROS = "estante_livros";
const FRASES = "estante_frases";
const COLECOES = "estante_colecoes";
/** Extras pessoais de livros do clube (tempo de leitura, favorito…); o resto vem do clube e não é alterado aqui. */
export const EXTRAS_CLUBE = "estante_clube_extras";
export const CAMPOS_EXTRAS_CLUBE = ["registros", "favorito", "colecoes", "clima", "ritmo", "resenha", "tags"] as const;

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
    abandonadoEm: status === "abandonado" ? dados.abandonadoEm ?? hoje() : undefined,
    paginasLidas: status === "lido" ? dados.paginas : dados.paginasLidas,
    criadoEm: new Date().toISOString(),
  }));
}

export async function atualizarLivro(id: string, campos: Partial<Livro>) {
  const { id: _ignorado, ...resto } = campos as Livro;
  if (veioDoClube(id)) {
    // status, nota, datas e progresso são do clube; só os extras pessoais ficam guardados aqui
    const extras = Object.fromEntries(Object.entries(resto).filter(([k]) => (CAMPOS_EXTRAS_CLUBE as readonly string[]).includes(k)));
    if (Object.keys(extras).length) await setDoc(doc(db, EXTRAS_CLUBE, id.slice(PREFIXO_CLUBE.length)), paraUpdate(extras), { merge: true });
    return;
  }
  await updateDoc(doc(db, LIVROS, id), paraUpdate(resto));
}

export async function excluirLivro(id: string) {
  if (veioDoClube(id)) return;
  await deleteDoc(doc(db, LIVROS, id));
}

export async function mudarStatus(l: Livro, status: Status) {
  const up: Partial<Livro> = { status };
  if (status !== "quero_ler" && !l.dataInicio) up.dataInicio = hoje();
  if (status === "abandonado") { up.abandonadoEm = l.abandonadoEm ?? hoje(); }
  else if (l.abandonadoEm) up.abandonadoEm = undefined;
  if (status === "lido") {
    if (!l.dataFim) up.dataFim = hoje();
    if (l.paginas) Object.assign(up, comRegistro(l, l.paginas));
  }
  await atualizarLivro(l.id, up);
}

/** Atualiza o progresso e registra no histórico a leitura do dia. */
export async function registrarProgresso(l: Livro, novoValor: number): Promise<Partial<Livro>> {
  const max = l.paginas ?? Infinity;
  const v = Math.min(max, Math.max(0, Math.round(novoValor) || 0));
  const campos = comRegistro(l, v);
  await atualizarLivro(l.id, campos);
  return campos; // quem grava de novo em seguida parte daqui, não de uma cópia antiga do livro
}

export async function criarFrase(f: Pick<Frase, "texto" | "livro" | "autor"> & { pagina?: number }) {
  await addDoc(collection(db, FRASES), limpar({ ...f, criadoEm: new Date().toISOString() }));
}
export async function excluirFrase(id: string) {
  await deleteDoc(doc(db, FRASES, id));
}

export async function salvarMeta(m: Meta) {
  await setDoc(doc(db, "estante_config", "meta"), limpar(m));
}

export async function criarColecao(c: Pick<Colecao, "nome" | "descricao">) {
  await addDoc(collection(db, COLECOES), limpar({ nome: c.nome.trim(), descricao: c.descricao?.trim() || undefined, criadoEm: new Date().toISOString() }));
}

export async function atualizarColecao(id: string, c: Partial<Pick<Colecao, "nome" | "descricao">>) {
  await updateDoc(doc(db, COLECOES, id), paraUpdate({ nome: c.nome?.trim(), descricao: c.descricao?.trim() || undefined }));
}

/** Apaga a coleção e a retira dos livros (os livros em si não são apagados). */
export async function excluirColecao(id: string, livros: Livro[]) {
  await Promise.all(livros.filter(l => l.colecoes?.includes(id)).map(l => {
    const resto = l.colecoes!.filter(c => c !== id);
    return atualizarLivro(l.id, { colecoes: resto.length ? resto : undefined });
  }));
  await deleteDoc(doc(db, COLECOES, id));
}

export async function alternarColecao(l: Livro, colecaoId: string) {
  const atual = l.colecoes ?? [];
  const novo = atual.includes(colecaoId) ? atual.filter(c => c !== colecaoId) : [...atual, colecaoId];
  await atualizarLivro(l.id, { colecoes: novo.length ? novo : undefined });
}

/** Soma minutos de leitura cronometrada ao registro de hoje. */
export async function registrarMinutos(l: Livro, minutos: number): Promise<Livro["registros"]> {
  const m = Math.round(minutos);
  if (m <= 0) return l.registros;
  const dia = hoje();
  const regs = [...(l.registros ?? [])];
  const i = regs.findIndex(r => r.data === dia);
  if (i >= 0) regs[i] = { ...regs[i], minutos: (regs[i].minutos ?? 0) + m };
  else regs.push({ data: dia, paginas: 0, minutos: m });
  await atualizarLivro(l.id, { registros: regs });
  return regs;
}
