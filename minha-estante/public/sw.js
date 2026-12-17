/* Service worker da Minha Estante: abre o app sem internet.
   Os dados em si ficam no cache local do Firestore (leitura e escrita offline). */
const VERSAO = "estante-v1";
const ESTATICOS = `${VERSAO}-static`;
const PAGINAS = `${VERSAO}-pages`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (!k.startsWith(VERSAO)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // Firebase etc. passam direto

  // arquivos versionados do Next: nunca mudam, cache primeiro
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.open(ESTATICOS).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res;
    }));
    return;
  }
  // páginas: rede primeiro, cai para a última versão guardada
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(PAGINAS);
      try { const res = await fetch(req); if (res.ok) c.put("/", res.clone()); return res; }
      catch { return (await c.match("/")) || Response.error(); }
    })());
    return;
  }
  // imagens e ícones: devolve o guardado e atualiza em segundo plano
  if (/\.(png|webp|svg|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(caches.open(ESTATICOS).then(async c => {
      const hit = await c.match(req);
      const rede = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || rede;
    }));
  }
});
