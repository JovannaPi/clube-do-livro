import { addDoc, collection, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Livro } from "@/lib/types";
import { isoLocal } from "@/lib/utils";

/**
 * Livros de exemplo para ver a estante preenchida. Ficam marcados com `exemplo: true`
 * para poderem ser removidos de uma vez sem tocar nos livros de verdade.
 */
const dia = (atras: number) => { const d = new Date(); d.setDate(d.getDate() - atras); return isoLocal(d); };

const EXEMPLOS: Partial<Livro>[] = [
  { titulo: "Dom Casmurro", autor: "Machado de Assis", genero: "Clássico", status: "lido", nota: 9, paginas: 256, dataInicio: dia(40), dataFim: dia(30), favorito: true },
  { titulo: "O Pequeno Príncipe", autor: "Antoine de Saint-Exupéry", genero: "Fábula", status: "lido", nota: 10, paginas: 96, dataInicio: dia(70), dataFim: dia(66), favorito: true },
  { titulo: "Orgulho e Preconceito", autor: "Jane Austen", genero: "Romance", status: "lido", nota: 8, paginas: 424, dataInicio: dia(120), dataFim: dia(100) },
  { titulo: "Hábitos Atômicos", autor: "James Clear", genero: "Não-ficção", status: "lido", nota: 7, paginas: 320, dataInicio: dia(200), dataFim: dia(190) },
  { titulo: "A Hora da Estrela", autor: "Clarice Lispector", genero: "Clássico", status: "lendo", paginas: 88, paginasLidas: 41, dataInicio: dia(3),
    registros: [{ data: dia(2), paginas: 20 }, { data: dia(1), paginas: 21 }] },
  { titulo: "Duna", autor: "Frank Herbert", genero: "Ficção científica", status: "lendo", paginas: 680, paginasLidas: 210, dataInicio: dia(12),
    registros: [{ data: dia(5), paginas: 90 }, { data: dia(3), paginas: 70 }, { data: dia(0), paginas: 50 }] },
  { titulo: "Cem Anos de Solidão", autor: "Gabriel García Márquez", genero: "Realismo mágico", status: "quero_ler", paginas: 448 },
  { titulo: "Frankenstein", autor: "Mary Shelley", genero: "Terror", status: "quero_ler", paginas: 280 },
  { titulo: "Torto Arado", autor: "Itamar Vieira Junior", genero: "Romance", status: "quero_ler", paginas: 264 },
];

export async function popularExemplos() {
  for (const l of EXEMPLOS) {
    const dados = JSON.parse(JSON.stringify({ ...l, exemplo: true, criadoEm: new Date().toISOString() }));
    await addDoc(collection(db, "estante_livros"), dados);
  }
}

export async function removerExemplos(livros: Livro[]) {
  for (const l of livros.filter(x => x.exemplo)) await deleteDoc(doc(db, "estante_livros", l.id));
}
