import type { Livro } from "./types";
import { buscarLivros, type ResultadoBusca } from "./busca";
import { atualizarLivro } from "./store";
import { hoje } from "./utils";

/** Livro de verdade (não de exemplo) ao qual falta capa, autor, sinopse ou páginas. */
export const precisaCompletar = (l: Livro) => !l.exemplo && !l.doClube && (!l.capaUrl || !l.autor || !l.sinopse || !l.paginas);

const chave = (t?: string) => (t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Resultado que é mesmo o livro: título igual (ou o resultado começa com ele) e, se há autor, o sobrenome confere. */
function escolherResultado(l: Livro, itens: ResultadoBusca[]): ResultadoBusca | null {
  const t = chave(l.titulo);
  const sobrenome = chave(l.autor).split(" ").pop();
  const bate = (r: ResultadoBusca) => {
    const x = chave(r.titulo);
    const titulo = x === t || (t.length >= 5 && x.startsWith(t + " "));
    const autor = !sobrenome || chave(r.autor).split(" ").includes(sobrenome);
    return titulo && autor;
  };
  const achados = itens.filter(bate);
  // com vários candidatos, prefere o que tem mais dados
  const nota = (r: ResultadoBusca) => (r.capaUrl ? 2 : 0) + (r.sinopse ? 1 : 0) + (r.paginas ? 1 : 0) + (r.autor ? 1 : 0);
  return achados.sort((a, b) => nota(b) - nota(a))[0] ?? null;
}

/** Só preenche o que está vazio: nada do que você digitou é sobrescrito. */
export function dadosQueFaltam(l: Livro, r: ResultadoBusca): Partial<Livro> {
  const d: Partial<Livro> = {};
  if (!l.capaUrl && r.capaUrl) d.capaUrl = r.capaUrl;
  if (!l.autor && r.autor) d.autor = r.autor;
  if (!l.sinopse && r.sinopse) d.sinopse = r.sinopse;
  if (!l.genero && r.genero) d.genero = r.genero;
  if (!l.paginas && r.paginas) { d.paginas = r.paginas; if (!l.tipoProgresso) d.tipoProgresso = "paginas"; }
  return d;
}

export type Resultado = { campos: string[]; falhou: boolean };
const NOMES: Record<string, string> = { capaUrl: "capa", autor: "autor", sinopse: "sinopse", genero: "gênero", paginas: "páginas" };

/**
 * Procura os dados que faltam num livro e grava só o que achou.
 * `falhou` = as duas fontes estavam fora do ar (nada foi gravado, dá para tentar de novo).
 */
export async function completarLivro(l: Livro, sinal?: AbortSignal): Promise<Resultado> {
  let itens: ResultadoBusca[];
  try { itens = await buscarLivros({ titulo: l.titulo, autor: l.autor }, sinal); }
  catch { return { campos: [], falhou: true }; }
  const r = escolherResultado(l, itens);
  const d = r ? dadosQueFaltam(l, r) : {};
  const campos = Object.keys(d).filter(k => NOMES[k]).map(k => NOMES[k]);
  await atualizarLivro(l.id, { ...d, buscouDadosEm: hoje() });
  return { campos, falhou: false };
}
