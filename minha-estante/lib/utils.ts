import type { Livro } from "./types";

/** Data local (não UTC) no formato AAAA-MM-DD. */
export function isoLocal(d: Date = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${dia}`;
}
export const hoje = () => isoLocal();
export const mesAtual = () => hoje().slice(0, 7);

export function formatarData(iso?: string) {
  return iso ? iso.split("-").reverse().join("/") : "";
}

export function diasDeLeitura(inicio?: string, fim?: string) {
  if (!inicio || !fim) return null;
  const diff = Math.abs(new Date(fim).getTime() - new Date(inicio).getTime());
  return Math.max(1, Math.ceil(diff / 86_400_000));
}

/** Ano em que o livro foi concluído (data de fim; se faltar, a de cadastro). */
export function anoConclusao(l: Livro): number | null {
  const d = l.dataFim || l.criadoEm;
  return d ? Number(d.slice(0, 4)) : null;
}

/** O Firestore rejeita `undefined`; remove esses campos antes de gravar. */
export function limpar<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

export function unidade(l: Pick<Livro, "tipoProgresso">) {
  return l.tipoProgresso === "capitulos" ? "cap." : "págs";
}

export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function saudacao(d = new Date()) {
  const h = d.getHours();
  return h < 5 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export const normalizar = (s?: string) => (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function lerTags(texto: string): string[] {
  return Array.from(new Set(texto.split(",").map(t => t.trim()).filter(Boolean)));
}

/** Soma `delta` de leitura ao registro do dia (cria ou atualiza). */
export function comRegistro(l: Livro, novoValor: number): Partial<Livro> {
  const antes = l.paginasLidas ?? 0;
  const delta = novoValor - antes;
  const campos: Partial<Livro> = { paginasLidas: novoValor };
  if (delta > 0) {
    const dia = hoje();
    const regs = [...(l.registros ?? [])];
    const i = regs.findIndex(r => r.data === dia);
    if (i >= 0) regs[i] = { data: dia, paginas: regs[i].paginas + delta };
    else regs.push({ data: dia, paginas: delta });
    campos.registros = regs;
  }
  return campos;
}

/** Previsão de término a partir do ritmo dos últimos 14 dias de registro. */
export function previsaoTermino(l: Livro): { dias: number; data: Date } | null {
  if (!l.paginas || l.paginasLidas == null) return null;
  const falta = l.paginas - l.paginasLidas;
  if (falta <= 0) return null;
  const hojeIso = isoLocal();
  const diasEntre = (de: string) => Math.max(1, Math.round((new Date(hojeIso + "T12:00:00").getTime() - new Date(de + "T12:00:00").getTime()) / 86400000) + 1);
  let ritmo = 0;
  const corte = new Date(); corte.setDate(corte.getDate() - 13);
  const recentes = (l.registros ?? []).filter(r => r.data >= isoLocal(corte) && r.paginas > 0);
  if (recentes.length) {
    // dias contados desde a primeira leitura da janela (até 14), para não diluir o ritmo de quem começou há pouco
    const primeiro = recentes.reduce((m, r) => (r.data < m ? r.data : m), recentes[0].data);
    ritmo = recentes.reduce((s, r) => s + r.paginas, 0) / Math.min(14, diasEntre(primeiro));
  } else if (l.doClube && l.dataInicio && l.paginasLidas > 0) {
    // livro do clube não tem páginas por dia: usa o que já avançou desde que começou
    ritmo = l.paginasLidas / Math.min(60, diasEntre(l.dataInicio));
  }
  if (!ritmo) return null;
  const dias = Math.ceil(falta / ritmo);
  const data = new Date(); data.setDate(data.getDate() + dias);
  return { dias, data };
}

/** Data da última leitura registrada (ou do início); usada para destacar o livro mais recente. */
export const ultimaLeitura = (l: Livro) => (l.registros ?? []).reduce((m, r) => (r.data > m ? r.data : m), l.dataInicio ?? "");

/** Dias (AAAA-MM-DD) com alguma leitura registrada, em qualquer livro. */
export function diasDeLeituraRegistrados(livros: Livro[]): Set<string> {
  const s = new Set<string>();
  livros.forEach(l => l.registros?.forEach(r => (r.paginas > 0 || (r.minutos ?? 0) > 0) && s.add(r.data)));
  return s;
}

/** Quantos dias seguidos perdidos ainda dá para recuperar. */
export const MAX_DIAS_RECUPERAR = 3;
/** Meta de tempo diária usada quando você ainda não definiu uma. */
export const META_MIN_PADRAO = 30;

const doIso = (iso: string) => { const [a, m, d] = iso.split("-").map(Number); return new Date(a, m - 1, d, 12); };
const diaAnterior = (iso: string) => { const d = doIso(iso); d.setDate(d.getDate() - 1); return isoLocal(d); };
const proximoDia = (iso: string) => { const d = doIso(iso); d.setDate(d.getDate() + 1); return isoLocal(d); };
/** Folgas guardadas no máximo. */
export const MAX_FOLGAS = 2;

/**
 * Recuperar sequência (estilo Duolingo): se você perdeu de 1 a 3 dias seguidos, ler o DOBRO da meta
 * de tempo no dia em que voltar (ex.: 60 min em vez de 30) preenche os dias perdidos.
 * Tudo é calculado do histórico de leitura; nada extra é gravado.
 */
export function comRecuperacao(livros: Livro[], metaMin?: number) {
  const lidos = diasDeLeituraRegistrados(livros);
  const mins = new Map<string, number>();
  livros.forEach(l => l.registros?.forEach(r => r.minutos && mins.set(r.data, (mins.get(r.data) ?? 0) + r.minutos)));
  const limite = 2 * (metaMin || META_MIN_PADRAO);
  const recuperados = new Set<string>();
  for (const d of lidos) {
    if ((mins.get(d) ?? 0) < limite) continue;
    const buraco: string[] = [];
    let k = diaAnterior(d);
    while (!lidos.has(k) && buraco.length <= MAX_DIAS_RECUPERAR) { buraco.push(k); k = diaAnterior(k); }
    if (buraco.length >= 1 && buraco.length <= MAX_DIAS_RECUPERAR && lidos.has(k)) buraco.forEach(x => recuperados.add(x));
  }
  const base = new Set([...lidos, ...recuperados]);

  // folga: a cada 7 dias seguidos você ganha uma (guarda até 2); ela cobre sozinha um dia perdido
  const hojeIso = hoje();
  const congelados = new Set<string>();
  let folgas = 0, corrente = 0;
  if (base.size) {
    const primeiro = [...base].sort()[0];
    const fim = base.has(hojeIso) ? hojeIso : diaAnterior(hojeIso);
    for (let d = primeiro; d <= fim; d = proximoDia(d)) {
      if (base.has(d)) corrente++;
      else if (corrente > 0 && folgas > 0) { folgas--; congelados.add(d); corrente++; }
      else { corrente = 0; continue; }
      if (corrente % 7 === 0) folgas = Math.min(MAX_FOLGAS, folgas + 1);
    }
  }
  const dias = new Set([...base, ...congelados]);
  const paraProximaFolga = corrente > 0 ? 7 - (corrente % 7) : 7;

  // há uma sequência quebrada que ainda dá para recuperar hoje?
  let pendente: { perdidos: number; anterior: number; minutosHoje: number; limite: number } | null = null;
  let ultimo = diaAnterior(hojeIso), vazios = 0;
  while (!dias.has(ultimo) && vazios <= MAX_DIAS_RECUPERAR) { vazios++; ultimo = diaAnterior(ultimo); }
  if (vazios >= 1 && vazios <= MAX_DIAS_RECUPERAR && dias.has(ultimo)) {
    let anterior = 0;
    for (let k = ultimo; dias.has(k); k = diaAnterior(k)) anterior++;
    if (anterior >= 2) pendente = { perdidos: vazios, anterior, minutosHoje: mins.get(hojeIso) ?? 0, limite };
  }
  return { dias, recuperados, congelados, folgas, paraProximaFolga, limite, pendente };
}

/** Sequência atual (conta até ontem se hoje ainda não leu) e a maior de todas. */
export function sequencias(dias: Set<string>): { atual: number; melhor: number; leuHoje: boolean } {
  const leuHoje = dias.has(hoje());
  const d = new Date();
  if (!leuHoje) d.setDate(d.getDate() - 1);
  let atual = 0;
  while (dias.has(isoLocal(d))) { atual++; d.setDate(d.getDate() - 1); }
  const ord = [...dias].sort();
  let melhor = 0, corrente = 0, ant: Date | null = null;
  for (const k of ord) {
    const [a, m, dd] = k.split("-").map(Number);
    const dt = new Date(a, m - 1, dd);
    corrente = ant && Math.round((dt.getTime() - ant.getTime()) / 86_400_000) === 1 ? corrente + 1 : 1;
    melhor = Math.max(melhor, corrente);
    ant = dt;
  }
  return { atual, melhor, leuHoje };
}

/** Última atividade do livro (registro, início ou cadastro), em AAAA-MM-DD. */
export function ultimaAtividade(l: Livro): string | null {
  const datas = [...(l.registros?.map(r => r.data) ?? []), l.dataInicio, l.criadoEm?.slice(0, 10)].filter(Boolean) as string[];
  return datas.length ? datas.sort().at(-1)! : null;
}

export function diasDesde(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  const h = new Date(); const base = new Date(h.getFullYear(), h.getMonth(), h.getDate());
  return Math.round((base.getTime() - new Date(a, m - 1, d).getTime()) / 86_400_000);
}

/** Livros "lendo" sem atividade há `limite` dias ou mais. */
export function livrosParados(livros: Livro[], limite = 14): { livro: Livro; dias: number }[] {
  return livros.filter(l => l.status === "lendo").flatMap(l => {
    const u = ultimaAtividade(l);
    const dias = u ? diasDesde(u) : 0;
    return dias >= limite ? [{ livro: l, dias }] : [];
  }).sort((a, b) => b.dias - a.dias);
}

export function concluidosNoMes(livros: Livro[], mes: string) {
  return livros.filter(l => l.status === "lido" && !l.foraDoDesafio && (l.dataFim || l.criadoEm || "").slice(0, 7) === mes).length;
}

/* ───────── tempo de leitura, humor do gato e retrospectiva ───────── */

export function minutosDoDia(livros: Livro[], iso: string) {
  return livros.reduce((s, l) => s + (l.registros?.filter(r => r.data === iso).reduce((a, r) => a + (r.minutos ?? 0), 0) ?? 0), 0);
}
export function minutosTotais(livros: Livro[], ano?: number) {
  return livros.reduce((s, l) => s + (l.registros ?? []).filter(r => !ano || r.data.startsWith(String(ano))).reduce((a, r) => a + (r.minutos ?? 0), 0), 0);
}

export type Humor = "dormindo" | "alerta";
/** O gato acorda (um olho aberto) quando há sequência de leitura de 2+ dias ou se você leu hoje. */
export function humorDoGato(livros: Livro[]): Humor {
  const s = sequencias(diasDeLeituraRegistrados(livros));
  return s.leuHoje ? "alerta" : "dormindo"; // acordado só se registrou leitura hoje
}

/** Páginas por dia nos últimos 14 dias (0 se não há registros). */
export function ritmoDiario(l: Livro) {
  const corte = new Date(); corte.setDate(corte.getDate() - 13);
  const desde = isoLocal(corte);
  return (l.registros ?? []).filter(r => r.data >= desde).reduce((s, r) => s + r.paginas, 0) / 14;
}

/** Livros que provavelmente dá para terminar em uma semana, no seu ritmo (ou 25/dia sem histórico). */
export function cabeNaSemana(l: Livro, ritmoGeral: number) {
  if (!l.paginas) return false;
  const falta = l.paginas - (l.paginasLidas ?? 0);
  return falta <= Math.max(ritmoGeral, 25) * 7;
}

export function resumoDoAno(livros: Livro[], ano: number) {
  const lidos = livros.filter(l => l.status === "lido" && anoConclusao(l) === ano);
  const paginas = lidos.reduce((s, l) => s + (l.paginas ?? 0), 0);
  const generos = new Map<string, number>();
  lidos.forEach(l => l.genero && generos.set(l.genero, (generos.get(l.genero) ?? 0) + 1));
  const generoFavorito = [...generos.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  const comDias = lidos.map(l => ({ l, d: diasDeLeitura(l.dataInicio, l.dataFim) })).filter((x): x is { l: Livro; d: number } => x.d != null);
  const maisRapido = comDias.sort((a, b) => a.d - b.d)[0] ?? null;
  const maisLongo = [...lidos].filter(l => l.paginas).sort((a, b) => b.paginas! - a.paginas!)[0] ?? null;
  const porMes = Array.from({ length: 12 }, () => 0);
  lidos.forEach(l => { const m = Number((l.dataFim ?? "").slice(5, 7)); if (m) porMes[m - 1]++; });
  const topo = Math.max(...porMes);
  const melhorMes = topo > 0 ? porMes.indexOf(topo) : null;
  const melhorNota = [...lidos].filter(l => l.nota).sort((a, b) => b.nota! - a.nota!)[0] ?? null;
  return { lidos, paginas, generoFavorito, maisRapido, maisLongo, melhorMes, melhorNota, minutos: minutosTotais(livros, ano) };
}

/* ───────── nota em meios pontos, humor/ritmo e releituras ───────── */

/** 8 → "8", 8.5 → "8,5". */
export const fmtNota = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ","));

export const CLIMAS = ["Leve", "Tenso", "Emocionante", "Divertido", "Emotivo", "Sombrio"] as const;
export const RITMOS: { id: "lento" | "medio" | "rapido"; nome: string }[] = [{ id: "lento", nome: "Lento" }, { id: "medio", nome: "Médio" }, { id: "rapido", nome: "Rápido" }];

/** Climas e ritmos mais frequentes entre os livros lidos informados. */
export function resumoHumor(lidos: Livro[]) {
  const climas = new Map<string, number>(), ritmos = new Map<string, number>();
  lidos.forEach(l => { l.clima?.forEach(c => climas.set(c, (climas.get(c) ?? 0) + 1)); if (l.ritmo) ritmos.set(l.ritmo, (ritmos.get(l.ritmo) ?? 0) + 1); });
  const ord = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);
  return { climas: ord(climas), ritmos: ord(ritmos) };
}

/** "2 h 05 min", "35 min". */
export const fmtHoras = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")} min` : ""}` : `${min} min`);

/** Tempo cronometrado no ano: total, por mês e por livro (só livros com minutos). */
export function horasDoAno(livros: Livro[], ano: number) {
  const porMes = Array.from({ length: 12 }, () => 0);
  const porLivro: { livro: Livro; min: number }[] = [];
  const dias = new Set<string>();
  for (const l of livros) {
    let soma = 0;
    for (const r of l.registros ?? []) {
      if (!r.minutos || !r.data.startsWith(String(ano))) continue;
      porMes[Number(r.data.slice(5, 7)) - 1] += r.minutos; soma += r.minutos; dias.add(r.data);
    }
    if (soma) porLivro.push({ livro: l, min: soma });
  }
  const total = porMes.reduce((a, b) => a + b, 0);
  return { total, porMes, porLivro: porLivro.sort((a, b) => b.min - a.min).slice(0, 5), dias: dias.size, mediaDia: dias.size ? Math.round(total / dias.size) : 0 };
}
