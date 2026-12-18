import { deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Livro } from "@/lib/types";

/** Remove de uma vez os livros de exemplo (marcados com `exemplo: true`), sem tocar nos de verdade. */
export async function removerExemplos(livros: Livro[]) {
  for (const l of livros.filter(x => x.exemplo)) await deleteDoc(doc(db, "estante_livros", l.id));
}
