/** Ícone da aba do navegador: o gatinho acordado (leu hoje) ou dormindo (ainda não leu). */
export function iconeDoGato(acordado: boolean): string {
  const olhos = acordado
    ? `<ellipse cx="9.6" cy="13" rx="2" ry="2.1" fill="#f6f0e2"/><ellipse cx="16.4" cy="13" rx="2" ry="2.1" fill="#f6f0e2"/><ellipse cx="9.9" cy="13.2" rx=".8" ry="1.3" fill="#26232f"/><ellipse cx="16.7" cy="13.2" rx=".8" ry="1.3" fill="#26232f"/><path d="M11.4 17.2Q13 18.8 14.6 17.2" stroke="#f6f0e2" stroke-width="1.1" fill="none" stroke-linecap="round"/>`
    : `<path d="M8.5 13.5Q10 15 11.5 13.5M14.5 13.5Q16 15 17.5 13.5" stroke="#f6f0e2" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 32 32"><rect x="-3" y="-3" width="32" height="32" rx="7" fill="#e3c47f"/><path d="M4 12L5 2L11 7Q13 6.5 15 7L21 2L22 12Q23 20 13 22Q3 20 4 12Z" fill="#26232f"/>${olhos}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function trocarIconeDaAba(acordado: boolean) {
  const href = iconeDoGato(acordado);
  const antigos = document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]');
  if (antigos.length) antigos.forEach(l => { l.type = "image/svg+xml"; l.removeAttribute("sizes"); l.href = href; });
  else { const l = document.createElement("link"); l.rel = "icon"; l.type = "image/svg+xml"; l.href = href; document.head.appendChild(l); }
}
