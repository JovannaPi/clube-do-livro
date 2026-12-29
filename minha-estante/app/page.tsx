"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import { BarChart3, BookOpen, Home, Layers, LogOut, Moon, Quote, Sun } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, doc, onSnapshot, orderBy, query } from "firebase/firestore";
import type { Colecao, Frase, Livro, Meta } from "@/lib/types";
import { criarLivro, atualizarLivro } from "@/lib/store";
import { removerExemplos } from "@/lib/exemplos";
import { ouvirClube, type EstadoClube } from "@/lib/clube";
import { ouvirConta, sairDaConta, type Conta } from "@/lib/conta";
import Login from "@/components/Login";
import FrasesLaterais from "@/components/FrasesLaterais";
import { trocarIconeDaAba } from "@/lib/icone";
import { estadoDoJogo } from "@/lib/jogo";
import { hoje } from "@/lib/utils";
import { comExtras, frasesComClube, PREFIXO_CLUBE, semRepetidos } from "@/lib/clubeMapa";
import ConectarClube from "@/components/ConectarClube";
import { humorDoGato } from "@/lib/utils";
import Inicio from "@/components/Inicio";
import Estante from "@/components/Estante";
import Frases from "@/components/Frases";
import Colecoes from "@/components/Colecoes";
import Estatisticas from "@/components/Estatisticas";
import LivroDetalhe from "@/components/LivroDetalhe";
import LivroForm from "@/components/LivroForm";
import Celebracao from "@/components/Celebracao";
import ModoLeitura from "@/components/ModoLeitura";
import { TintaDefs } from "@/components/Carimbo";
import PWA from "@/components/PWA";
import { GatoCabeca, HumorGato, type Reacao } from "@/components/Ilustracoes";

const TABS = [
  { id: "inicio", label: "Início", icon: Home },
  { id: "estante", label: "Estante", icon: BookOpen },
  { id: "colecoes", label: "Coleções", icon: Layers },
  { id: "frases", label: "Frases", icon: Quote },
  { id: "stats", label: "Estatísticas", icon: BarChart3 },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function MinhaEstante() {
  const [conta, setConta] = useState<Conta | null | undefined>(undefined); // undefined = ainda checando o login
  const [tab, setTab] = useState<TabId>("inicio");
  const [isDark, setIsDark] = useState(false);
  const [lendoId, setLendoId] = useState<string | null>(null);
  const [livros, setLivros] = useState<Livro[] | null>(null);
  const [frases, setFrases] = useState<Frase[]>([]);
  const [colecoes, setColecoes] = useState<Colecao[]>([]);
  const [meta, setMeta] = useState<Meta>({ ano: new Date().getFullYear(), meta: 12 });
  const [extrasClube, setExtrasClube] = useState<Record<string, Partial<Livro>>>({});
  const [clube, setClube] = useState<EstadoClube>({ situacao: "carregando", livros: [] });
  const [erro, setErro] = useState("");
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const [form, setForm] = useState<"novo" | "editar" | null>(null);
  const [celebrar, setCelebrar] = useState<string | null>(null);

  useEffect(() => ouvirConta(setConta), []);

  useEffect(() => {
    if (!conta) { setLivros(null); return; }
    const onErr = () => setErro("Não consegui carregar seus dados. Verifique a conexão.");
    const unsubs = [
      onSnapshot(query(collection(db, "estante_livros"), orderBy("titulo")), s => setLivros(s.docs.map(d => ({ id: d.id, ...d.data() } as Livro))), onErr),
      onSnapshot(query(collection(db, "estante_frases"), orderBy("criadoEm", "desc")), s => setFrases(s.docs.map(d => ({ id: d.id, ...d.data() } as Frase))), onErr),
      onSnapshot(query(collection(db, "estante_colecoes"), orderBy("nome")), s => setColecoes(s.docs.map(d => ({ id: d.id, ...d.data() } as Colecao))), onErr),
      onSnapshot(collection(db, "estante_clube_extras"), s => setExtrasClube(Object.fromEntries(s.docs.map(d => [d.id, d.data() as Partial<Livro>]))), onErr),
      onSnapshot(doc(db, "estante_config", "meta"), s => { if (s.exists()) setMeta({ ...(s.data() as Meta), ano: new Date().getFullYear() }); }, onErr), // a meta vale para o ano corrente: na virada do ano ela se renova sozinha
    ];
    return () => unsubs.forEach(u => u());
  }, [conta?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!conta) return;
    try { return ouvirClube(setClube); } catch { setClube({ situacao: "desconectado", livros: [] }); }
  }, [conta?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const salvo = localStorage.getItem("estante-tema");
    setIsDark(salvo ? salvo === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", isDark); }, [isDark]);
  const alternarTema = () => setIsDark(d => { localStorage.setItem("estante-tema", d ? "light" : "dark"); return !d; });

  const todasFrases = useMemo(() => frasesComClube(frases, clube.frases), [frases, clube.frases]);
  // 3 frases sorteadas (refeitas só quando a quantidade muda), as mesmas em todas as abas
  const laterais = useMemo(() => [...todasFrases].sort(() => Math.random() - 0.5).slice(0, 3), [todasFrases.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const { unicos: doClube, repetidos } = semRepetidos(clube.livros.map(l => comExtras(l, extrasClube[l.id.slice(PREFIXO_CLUBE.length)])), livros ?? []);
  const lista = livros ? [...livros, ...doClube] : [];
  const leuHoje = humorDoGato(lista) === "alerta";
  const jogo = useMemo(() => estadoDoJogo(lista, todasFrases, meta), [livros, clube.livros, extrasClube, todasFrases, meta]); // eslint-disable-line react-hooks/exhaustive-deps
  const reacao: Reacao = lista.some(l => l.status === "lido" && l.dataFim === hoje()) ? "festa"
    : leuHoje && jogo.seq.atual >= 30 ? "chapeu"
    : leuHoje && jogo.seq.atual >= 7 ? "chama"
    : !jogo.seq.atual && jogo.seq.melhor >= 7 ? "triste" : null;

  // avisa quando uma conquista nova é desbloqueada ou o nível sobe (a primeira vez só registra o que já existe)
  useEffect(() => {
    if (!conta || livros === null || clube.situacao === "carregando") return;
    const chave = "estante-jogo";
    const feitas = jogo.conquistas.filter(c => c.feita).map(c => c.id);
    let antes: { feitas: string[]; nivel: number } | null = null;
    try { antes = JSON.parse(localStorage.getItem(chave) || "null"); } catch { /* ignora */ }
    localStorage.setItem(chave, JSON.stringify({ feitas: Array.from(new Set([...(antes?.feitas ?? []), ...feitas])), nivel: Math.max(antes?.nivel ?? 1, jogo.nivel.nivel) }));
    if (!antes) return;
    const nova = jogo.conquistas.find(c => c.feita && !antes!.feitas.includes(c.id));
    if (nova) setCelebrar(`🏅 Nova conquista: ${nova.nome}!`);
    else if (jogo.nivel.nivel > antes.nivel) setCelebrar(`⭐ Nível ${jogo.nivel.nivel}: ${jogo.nivel.nome}!`);
  }, [jogo, conta?.uid, livros === null, clube.situacao]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (conta) trocarIconeDaAba(leuHoje); }, [leuHoje, conta?.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const aberto = lista.find(l => l.id === abertoId) ?? null;
  const irPara = (t: TabId) => { setTab(t); window.scrollTo({ top: 0 }); };
  const fimCelebracao = useCallback(() => setCelebrar(null), []);

  async function salvarForm(dados: Partial<Livro>) {
    if (form === "editar" && aberto) await atualizarLivro(aberto.id, dados);
    else await criarLivro(dados);
    setForm(null);
  }

  if (conta === undefined) return <main aria-busy="true" style={{ minHeight: "100vh" }} />;
  if (conta === null) return <Login />;

  return (
    <HumorGato.Provider value={humorDoGato(lista)}>
      <TintaDefs />
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden>
              <GatoCabeca reacao={reacao} />
            </div>
            <div>
              <div className="brand-name">Minha Estante</div>
              <div className="brand-sub">{livros ? `${lista.length} ${lista.length === 1 ? "título" : "títulos"} · ${lista.filter(l => l.status === "lido").length} lidos · nv ${jogo.nivel.nivel}` : "carregando…"}</div>
            </div>
          </div>
          <nav className="nav" aria-label="Seções">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => irPara(id)} aria-current={tab === id ? "page" : undefined}><Icon size={16} />{label}</button>
            ))}
          </nav>
          <div className="topbar-acoes">
            <img className="exlibris" src="/ex-libris-pequeno.webp" alt="Ex-libris: Minha Biblioteca, Jovanna Pinheiro" width={64} height={64} loading="lazy" decoding="async" />
            <button className="icon-btn" onClick={alternarTema} aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}>{isDark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="icon-btn" onClick={() => { if (confirm("Sair da estante neste aparelho? Seus livros continuam guardados.")) sairDaConta(); }} aria-label="Sair da conta"><LogOut size={18} /></button>
          </div>
        </div>
      </header>

      <main className="container page">
        <FrasesLaterais frases={laterais} aba={tab} />
        {erro && <div role="alert" className="card" style={{ padding: "12px 16px", marginBottom: 20, color: "var(--danger)", fontWeight: 600, fontSize: 14 }}>{erro}</div>}

        {livros === null && !erro ? (
          <div aria-busy="true" aria-label="Carregando">
            <div className="skeleton" style={{ height: 16, width: 220 }} />
            <div className="skeleton" style={{ height: 56, width: "60%", margin: "18px 0 32px" }} />
            <div className="grid-capas">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: "2/3", borderRadius: 10 }} />)}</div>
          </div>
        ) : (
          <div key={tab} className="view-enter">
            {tab === "inicio" && <Inicio livros={lista} frases={todasFrases} meta={meta} onAbrir={setAbertoId} onNovo={() => setForm("novo")} onIr={irPara} onLer={setLendoId} />}
            {tab === "estante" && <Estante livros={lista} colecoes={colecoes} onAbrir={setAbertoId} onNovo={() => setForm("novo")} />}
            {tab === "colecoes" && <Colecoes colecoes={colecoes} livros={lista} onAbrir={setAbertoId} />}
            {tab === "frases" && <Frases frases={todasFrases} livros={lista} />}
            {tab === "stats" && <Estatisticas livros={lista} frases={todasFrases} meta={meta} onAbrir={setAbertoId} />}
          </div>
        )}
        {livros && (
          <footer className="rodape-demo">
            <div style={{ margin: "0 0 14px" }}><PWA /></div>
            <div style={{ margin: "0 0 14px" }}><ConectarClube estado={clube} repetidos={repetidos} /></div>
            {lista.some(l => l.exemplo) && <button className="link-discreto" onClick={async () => { if (confirm("Remover apenas os livros de exemplo? Os seus livros continuam.")) await removerExemplos(lista); }}>Remover livros de exemplo</button>}
          </footer>
        )}
      </main>

      <nav className="tabbar" aria-label="Seções">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => irPara(id)} aria-current={tab === id ? "page" : undefined}><Icon size={20} />{label === "Estatísticas" ? "Stats" : label}</button>
        ))}
      </nav>

      {aberto && form !== "editar" && <LivroDetalhe livro={aberto} frases={todasFrases} colecoes={colecoes} onFechar={() => setAbertoId(null)} onEditar={() => setForm("editar")} onConcluido={l => setCelebrar(`“${l.titulo}” concluído! 🎉`)} onLer={id => { setAbertoId(null); setLendoId(id); }} todos={lista} />}
      {lendoId && lista.find(l => l.id === lendoId) && <ModoLeitura livro={lista.find(l => l.id === lendoId)!} onFechar={() => setLendoId(null)} onConcluido={l => setCelebrar(`“${l.titulo}” concluído! 🎉`)} />}
      {form && (form === "novo" || aberto) && (
        <LivroForm inicial={form === "editar" ? aberto ?? undefined : undefined} generosExtras={Array.from(new Set(lista.map(l => l.genero).filter(Boolean) as string[]))} onSalvar={salvarForm} onFechar={() => setForm(null)} />
      )}
      {celebrar && <Celebracao mensagem={celebrar} onFim={fimCelebracao} />}
    </HumorGato.Provider>
  );
}
