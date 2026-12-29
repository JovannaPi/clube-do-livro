import { Award, BookOpen, Clock, Flame, Medal, Quote, Snowflake, Sparkles, Trophy } from "lucide-react";
import type { Conquista } from "@/lib/jogo";

const ICONES = { livro: BookOpen, chama: Flame, relogio: Clock, trofeu: Trophy, gelo: Snowflake, frase: Quote, estrela: Sparkles, medalha: Medal };

/** Nível de leitor (XP) e estante de conquistas. */
export default function Conquistas({ nivel, conquistas }: { nivel: { nivel: number; nome: string; xp: number; noNivel: number; tamanho: number; pct: number }; conquistas: Conquista[] }) {
  const feitas = conquistas.filter(c => c.feita).length;
  return (
    <section className="card conquistas" aria-label="Nível e conquistas">
      <div className="nivel">
        <div className="nivel-selo" aria-hidden><Award size={26} /><b>{nivel.nivel}</b></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="eyebrow">Nível {nivel.nivel}</div>
          <div className="nivel-nome">{nivel.nome}</div>
          <div className="progress-line" style={{ margin: "8px 0 4px" }} aria-label={`${nivel.pct}% do nível`}><i style={{ width: `${nivel.pct}%` }} /></div>
          <div className="muted" style={{ fontSize: 12 }}>{nivel.noNivel}/{nivel.tamanho} XP para o próximo nível · {nivel.xp} XP no total</div>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>1 XP por minuto lido ou página registrada · 100 por livro concluído · 5 por frase guardada.</div>
        </div>
      </div>
      <div className="eyebrow" style={{ margin: "18px 0 10px" }}>Conquistas · {feitas}/{conquistas.length}</div>
      <ul className="medalhas">
        {conquistas.map(c => {
          const Icone = ICONES[c.icone];
          return (
            <li key={c.id} data-feita={c.feita} title={c.desc}>
              <span className="medalha"><Icone size={20} /></span>
              <strong>{c.nome}</strong>
              <small>{c.feita ? "Conquistada!" : `${c.desc}${c.progresso ? ` (${c.progresso})` : ""}`}</small>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
