import { addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Colecao, Livro } from "@/lib/types";
import { normalizar } from "@/lib/utils";

export interface ItemImport { titulo: string; autor?: string; serie?: string; volume?: number; colecao?: string; genero?: string }

const L = (titulo: string, autor?: string, extra: Partial<ItemImport> = {}): ItemImport => ({ titulo, autor, ...extra });
const lupin = (v: number, t: string): ItemImport => L(t, "Maurice Leblanc", { serie: "Arsène Lupin", volume: v, colecao: "Arsène Lupin", genero: "Mistério" });
const hp = (v: number, t: string): ItemImport => L(`Harry Potter e ${t}`, "J.K. Rowling", { serie: "Harry Potter", volume: v, colecao: "Harry Potter", genero: "Fantasia" });
const king = (t: string): ItemImport => L(t, "Stephen King", { colecao: "Stephen King", genero: "Terror" });
const holmes = (t: string, autor = "Arthur Conan Doyle"): ItemImport => L(t, autor, { colecao: "Sherlock Holmes", genero: "Mistério" });
const agatha = (t: string): ItemImport => L(t, "Agatha Christie", { colecao: "Agatha Christie", genero: "Mistério" });

/** Lista transcrita dos prints da estante antiga (só o que estava legível). */
export const ESTANTE_ANTIGA: ItemImport[] = [
  king("It"), agatha("E Não Sobrou Nenhum"), L("1984", "George Orwell", { genero: "Distopia" }),
  lupin(1, "Arsène Lupin contra Herlock Sholmes"), lupin(2, "O Triângulo de Ouro"), lupin(3, "A Agulha Oca"), lupin(4, "A Rolha de Cristal"),
  lupin(5, "O Estilhaço de Obus"), lupin(6, "As Confissões de Arsène Lupin"), lupin(7, "O Ladrão de Casaca"),
  hp(1, "a Pedra Filosofal"), hp(2, "a Câmara Secreta"), hp(3, "o Prisioneiro de Azkaban"), hp(4, "o Cálice de Fogo"),
  hp(5, "a Ordem da Fênix"), hp(6, "o Enigma do Príncipe"), hp(7, "as Relíquias da Morte"),
  king("Doutor Sono"), king("Carrie, a Estranha"), king("Escuridão Total Sem Estrelas"),
  L("A Arte da Guerra", "Sun Tzu"), L("A Segunda Guerra Mundial"),
  L("Hitman", undefined, { serie: "Hitman", volume: 1, colecao: "Hitman", genero: "Mangá" }),
  L("Hitman", undefined, { serie: "Hitman", volume: 2, colecao: "Hitman", genero: "Mangá" }),
  L("Hitman", undefined, { serie: "Hitman", volume: 3, colecao: "Hitman", genero: "Mangá" }),
  L("Boneca de Ossos"), L("Contos de Fadas dos Irmãos Grimm", "Irmãos Grimm"), L("Drácula", "Bram Stoker", { genero: "Terror" }),
  L("Wild Cards", "George R. R. Martin"), L("Filha da Tempestade"), L("William Wenton", "Bobbie Peers"),
  holmes("O Cão dos Baskervilles"), holmes("Mais Aventuras de Sherlock Holmes"), holmes("As Aventuras de Sherlock Holmes"), holmes("Estudo em Vermelho"),
  agatha("Convite para um Homicídio"), agatha("O Mistério dos Sete Relógios (The ABC Murders)"), agatha("The Body in the Library"),
  L("A Garota do Lago"), L("O Símbolo Perdido", "Dan Brown"), L("O Guia do Mochileiro das Galáxias", "Douglas Adams", { genero: "Ficção científica" }),
  L("Minha Versão de Você", "Christina Lauren"), L("O Sombrio Chamado"), L("Alice Através do Espelho", "Lewis Carroll"),
  L("O Pequeno Príncipe", "Antoine de Saint-Exupéry"), L("A Biblioteca da Meia-Noite", "Matt Haig"),
  L("Em Águas Profundas", "F.T. Lukens"), L("A Paciente Silenciosa", "Alex Michaelides"), L("Os Demônios de Henry"), L("Castle High"),
  L("Deixada para Trás"), L("Extraordinário", "R.J. Palacio"), L("Entre Cabras e Ovelhas"), L("Por um Corredor Escuro"),
  L("Dança da Escuridão", "Marcus Barcelos"), L("Mordida"),
  L("A Vida Invisível de Addie LaRue", "V.E. Schwab", { genero: "Fantasia" }), L("Six of Crows", "Leigh Bardugo", { genero: "Fantasia" }),
  L("Tiger's Curse", "Colleen Houck", { genero: "Fantasia" }), L("Edgar Allan Poe", "Edgar Allan Poe"),
  L("I'll Be Gone in the Dark", "Michelle McNamara", { genero: "True crime" }),
];

/** Só o que ainda não está na estante (mesmo título + série/volume). */
export function pendentes(itens: ItemImport[], livros: Livro[]) {
  const chave = (t: string, v?: number) => `${normalizar(t)}|${v ?? ""}`;
  const tem = new Set(livros.map(l => chave(l.titulo, l.volume)));
  return itens.filter(i => !tem.has(chave(i.titulo, i.volume)));
}

/** Importa como "quero ler" e cria/associa as coleções. Nunca altera livros existentes. */
export async function importar(itens: ItemImport[], livros: Livro[], colecoes: Colecao[]) {
  const ids = new Map(colecoes.map(c => [normalizar(c.nome), c.id]));
  for (const nome of new Set(itens.map(i => i.colecao).filter(Boolean) as string[])) {
    if (ids.has(normalizar(nome))) continue;
    const ref = await addDoc(collection(db, "estante_colecoes"), { nome, criadoEm: new Date().toISOString() });
    ids.set(normalizar(nome), ref.id);
  }
  for (const i of pendentes(itens, livros)) {
    const dados = JSON.parse(JSON.stringify({
      titulo: i.titulo, autor: i.autor, genero: i.genero, serie: i.serie, volume: i.volume, status: "quero_ler",
      colecoes: i.colecao ? [ids.get(normalizar(i.colecao))] : undefined, criadoEm: new Date().toISOString(),
    }));
    await addDoc(collection(db, "estante_livros"), dados);
  }
}
