// Lombadas: nenhuma passa da prateleira e a cor vem da capa (imagem).
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const ano = new Date().getFullYear();
const verde = 'data:image/svg+xml;utf8,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='60' height='90'><rect width='60' height='90' fill='#ffffff'/><rect x='6' y='6' width='48' height='78' fill='#2a9d4a'/></svg>");
const L = {};
for (let i = 0; i < 70; i++) L['l' + i] = { titulo: 'Livro ' + i + ' com titulo ' + 'x'.repeat(i % 9), autor: 'A', status: 'quero_ler', paginas: 80 + (i * 53) % 700, criadoEm: ano + '-01-01T10:00:00Z' };
L.capa = { titulo: 'Capa Verde', autor: 'V', status: 'quero_ler', paginas: 200, capaUrl: verde, criadoEm: ano + '-01-01T10:00:00Z' };
const seed = { estante_livros: L, estante_frases: {}, estante_config: { meta: { ano, meta: 12 } } };
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + ' ' + d); if (!c) f++; };
(async () => {
  const b = await chromium.launch();
  for (const [nome, vp] of [['desktop', { width: 1280, height: 900 }], ['celular', { width: 390, height: 800 }], ['tablet', { width: 820, height: 900 }]]) {
    const p = await (await b.newContext({ viewport: vp })).newPage();
    const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
    await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(600);
    await p.getByRole('button', { name: 'Estante' }).first().click(); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      let pior = -999, linhas = 0, total = 0;
      document.querySelectorAll('.shelf > div').forEach(g => {
        const plank = g.querySelector('.shelf-plank').getBoundingClientRect();
        g.querySelectorAll('.spine').forEach(s => { total++; pior = Math.max(pior, s.getBoundingClientRect().right - plank.right); });
        linhas++;
      });
      return { pior, linhas, total, sobraH: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    ok(`${nome}: ${r.total} lombadas em ${r.linhas} prateleiras`, r.total === 71);
    ok(`${nome}: nenhuma passa do fim da madeira`, r.pior <= 0, `(pior ${r.pior}px)`);
    ok(`${nome}: sem rolagem horizontal`, r.sobraH <= 0, `(${r.sobraH}px)`);
    if (nome === 'desktop') {
      await p.waitForSelector('button.spine[data-cor-capa="sim"]', { timeout: 5000 }).catch(() => {});
      const cor = await p.locator('button.spine[aria-label="Capa Verde"]').evaluate(e => e.getAttribute('data-cor-capa') + '|' + e.style.background);
      ok('Lombada usa a cor da capa (verde)', cor.startsWith('sim|') && /rgb\((\d+), (\d+), (\d+)\)/.test(cor) && (m => +m[2] > +m[1] && +m[2] > +m[3])(cor.match(/rgb\((\d+), (\d+), (\d+)\)/)), cor.slice(0, 60));
      ok('Livro sem imagem mantém a cor do tema', (await p.locator('button.spine[aria-label^="Livro 1 "]').first().getAttribute('data-cor-capa')) === 'tema');
    }
    ok(`${nome}: sem erros de página`, erros.length === 0, erros.join('|'));
    await p.close();
  }
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
