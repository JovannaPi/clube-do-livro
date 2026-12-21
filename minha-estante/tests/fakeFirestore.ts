/* Firestore falso para testes locais: dados em memória + localStorage.
   Só é usado quando o build roda com ESTANTE_MOCK=1 (ver next.config.mjs). */
type Dados = Record<string, any>;
const KEY = "estante-mock-db";
const DEL = { __delete: true };
const subs = new Set<() => void>();

function ler(): Record<string, Record<string, Dados>> {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}
function gravar(db: Record<string, Record<string, Dados>>) {
  localStorage.setItem(KEY, JSON.stringify(db));
  subs.forEach(f => f());
}

export const getFirestore = () => ({});
export const collection = (_db: unknown, nome: string) => ({ tipo: "col", nome });
export const doc = (_db: unknown, nome: string, id: string) => ({ tipo: "doc", nome, id });
export const orderBy = (campo: string, dir: "asc" | "desc" = "asc") => ({ campo, dir });
export const query = (col: any, ...ords: any[]) => ({ ...col, ords });
export const deleteField = () => DEL;

export async function addDoc(col: any, dados: Dados) {
  const db = ler(); const id = "m" + Math.random().toString(36).slice(2, 10);
  (db[col.nome] ??= {})[id] = JSON.parse(JSON.stringify(dados)); gravar(db);
  return { id };
}
export async function setDoc(ref: any, dados: Dados, opcoes?: { merge?: boolean }) {
  const db = ler(); const col = (db[ref.nome] ??= {});
  if (opcoes?.merge) {
    const d = (col[ref.id] ??= {});
    for (const [k, v] of Object.entries(dados)) { if (v === DEL || (v && (v as any).__delete)) delete d[k]; else d[k] = v; }
  } else col[ref.id] = dados;
  gravar(db);
}
export async function updateDoc(ref: any, campos: Dados) {
  const db = ler(); const d = ((db[ref.nome] ??= {})[ref.id] ??= {});
  for (const [k, v] of Object.entries(campos)) { if (v === DEL || (v && (v as any).__delete)) delete d[k]; else d[k] = v; }
  gravar(db);
}
export async function deleteDoc(ref: any) { const db = ler(); delete db[ref.nome]?.[ref.id]; gravar(db); }

export function onSnapshot(alvo: any, cb: (s: any) => void) {
  const emitir = () => {
    const db = ler();
    if (alvo.tipo === "doc") {
      const d = db[alvo.nome]?.[alvo.id];
      cb({ exists: () => !!d, data: () => d, id: alvo.id });
      return;
    }
    let docs = Object.entries(db[alvo.nome] ?? {}).map(([id, d]) => ({ id, data: () => d }));
    for (const o of [...(alvo.ords ?? [])].reverse()) {
      docs = docs.sort((a, b) => String(a.data()[o.campo] ?? "").localeCompare(String(b.data()[o.campo] ?? "")) * (o.dir === "desc" ? -1 : 1));
    }
    cb({ docs });
  };
  subs.add(emitir); setTimeout(emitir, 50);
  return () => { subs.delete(emitir); };
}
