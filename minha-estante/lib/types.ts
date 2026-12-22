export type Status = "quero_ler" | "lendo" | "lido" | "abandonado";
export type Ritmo = "lento" | "medio" | "rapido";

export interface Livro {
  id: string;
  titulo: string;
  autor?: string;
  capaUrl?: string;
  genero?: string;
  serie?: string;
  volume?: number;
  status: Status;
  nota?: number;
  dataInicio?: string;
  dataFim?: string;
  tipoProgresso?: "paginas" | "capitulos";
  /** Total de páginas ou capítulos, conforme `tipoProgresso`. */
  paginas?: number;
  paginasLidas?: number;
  sinopse?: string;
  resenha?: string;
  favorito?: boolean;
  tags?: string[];
  /** Ids das coleções (`estante_colecoes`) a que o livro pertence. */
  colecoes?: string[];
  /** Histórico de leitura: páginas/capítulos lidos por dia. */
  registros?: Registro[];
  /** Dia em que o livro foi abandonado (status "abandonado"); a página em que parou fica em `paginasLidas`. */
  abandonadoEm?: string;
  /** Como foi a leitura: climas (leve, tenso…) e ritmo. */
  clima?: string[];
  ritmo?: Ritmo;
  /** Datas (AAAA-MM-DD) em que o livro foi lido de novo, sem duplicar o título. */
  releituras?: string[];
  /** Última vez que se procurou capa/autor/sinopse deste livro nas fontes online (evita repetir a busca em lote). */
  buscouDadosEm?: string;
  /** Livro lido que não deve contar no desafio do mês nem na meta do ano. */
  foraDoDesafio?: boolean;
  criadoEm?: string;
  /** Veio do clube do livro do calendário: somente leitura, não é gravado na estante. */
  doClube?: boolean;
  /** Livro de demonstração (botão "Popular com exemplos"). */
  exemplo?: boolean;
}

export interface Registro {
  data: string; // AAAA-MM-DD
  paginas: number;
  /** Minutos de leitura cronometrados no dia (Modo leitura). */
  minutos?: number;
}

export interface Frase {
  id: string;
  texto: string;
  livro: string;
  autor?: string;
  /** Página do livro onde a frase aparece. */
  pagina?: number;
  /** Capítulo do clube de onde a frase veio (frases do clube não são editáveis aqui). */
  capitulo?: number;
  origem?: "clube";
  criadoEm: string;
}

export interface Meta {
  ano: number;
  meta: number;
  /** Desafio recorrente: quantos livros concluir por mês. */
  metaMensal?: number;
  /** Meta diária de tempo de leitura, em minutos. */
  metaMinutos?: number;
}

export interface Colecao {
  id: string;
  nome: string;
  descricao?: string;
  criadoEm: string;
}
