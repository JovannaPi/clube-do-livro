/** Ícone da aba do navegador: o gatinho acordado (leu hoje) ou dormindo (ainda não leu). */
export function trocarIconeDaAba(acordado: boolean) {
  const href = acordado ? "/gatos/icone-acordado.png" : "/gatos/icone-dormindo.png";
  const antigos = document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]');
  if (antigos.length) antigos.forEach(l => { l.type = "image/png"; l.removeAttribute("sizes"); l.href = href; });
  else { const l = document.createElement("link"); l.rel = "icon"; l.type = "image/png"; l.href = href; document.head.appendChild(l); }
}
