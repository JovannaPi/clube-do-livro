"use client";

import { useEffect, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { baixarCanvas, compartilharCanvas } from "@/lib/imagens";
import { useEscape } from "@/lib/hooks";

type Props = { titulo: string; arquivo: string; texto: string; gerar: () => Promise<HTMLCanvasElement>; chave: string; controles?: React.ReactNode; onFechar: () => void };

/** Prévia de uma imagem desenhada em canvas, com baixar e compartilhar. */
export default function ImagemDialog({ titulo, arquivo, texto, gerar, chave, controles, onFechar }: Props) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [url, setUrl] = useState("");
  const [aviso, setAviso] = useState("");
  useEscape(true, onFechar);

  useEffect(() => {
    let vivo = true; setCanvas(null);
    gerar().then(c => { if (vivo) { setCanvas(c); setUrl(c.toDataURL("image/png")); } }).catch(() => vivo && setAviso("Não consegui montar a imagem."));
    return () => { vivo = false; };
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="overlay center" onClick={onFechar} style={{ zIndex: 90 }}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={titulo} onClick={e => e.stopPropagation()} style={{ width: "min(460px, 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <h2 className="display" style={{ fontSize: 26 }}>{titulo}</h2>
          <button className="icon-btn" onClick={onFechar} aria-label="Fechar"><X size={18} /></button>
        </div>
        {controles}
        <div className="imagem-previa">{url ? <img src={url} alt={`Prévia: ${titulo}`} /> : <div className="skeleton" style={{ aspectRatio: "4/5" }} />}</div>
        {aviso && <p role="status" className="muted" style={{ fontSize: 13 }}>{aviso}</p>}
        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          <button className="btn" style={{ flex: 1 }} disabled={!canvas} onClick={() => canvas && baixarCanvas(canvas, arquivo)}><Download size={16} /> Baixar</button>
          <button className="btn btn-primary" style={{ flex: 1 }} disabled={!canvas}
            onClick={async () => { if (canvas && !(await compartilharCanvas(canvas, arquivo, texto))) { baixarCanvas(canvas, arquivo); setAviso("Seu navegador não abre o compartilhamento; baixei a imagem."); } }}><Share2 size={16} /> Compartilhar</button>
        </div>
      </div>
    </div>
  );
}
