"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Registra o service worker e oferece a instalação como app. */
export default function PWA() {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [ios, setIos] = useState(false);
  const [instalado, setInstalado] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalado(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone);
    const antes = (e: Event) => { e.preventDefault(); setEvento(e as EventoInstalar); };
    const depois = () => { setEvento(null); setInstalado(true); };
    window.addEventListener("beforeinstallprompt", antes);
    window.addEventListener("appinstalled", depois);
    return () => { window.removeEventListener("beforeinstallprompt", antes); window.removeEventListener("appinstalled", depois); };
  }, []);

  if (instalado) return null;
  if (evento) {
    return <button className="btn btn-sm" onClick={async () => { await evento.prompt(); await evento.userChoice; setEvento(null); }}><Download size={14} /> Instalar app</button>;
  }
  if (ios) return <p className="muted" style={{ fontSize: 12, margin: 0 }}>Para instalar no iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>;
  return null;
}
