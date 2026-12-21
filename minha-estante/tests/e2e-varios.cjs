// Vários livros ao mesmo tempo: destaque = o lido por último; previsão por livro, sem diluir o ritmo.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const seed = { estante_livros: {
  a: { titulo: 'Livro Antigo', autor: 'X', status: 'lendo', paginas: 300, paginasLidas: 100, dataInicio: iso(-30), registros: [{ data: iso(-20), paginas: 100 }], criadoEm: iso(-30) + 'T10:00:00Z' },
  b: { titulo: 'Livro Recente', autor: 'Y', status: 'lendo', paginas: 100, paginasLidas: 20, dataInicio: iso(-1), registros: [{ data: iso(-1), paginas: 10 }, { data: iso(0), paginas: 10 }], criadoEm: iso(-1) + 'T10:00:00Z' } },
  estante_frases: {}, estante_config: { meta: { ano: new Date().getFullYear(), meta: 12 } } };
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + (d ? ' · ' + d : '')); if (!c) f++; };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await p.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(800);
  const h = await p.locator('main h1, main h2').first().innerText();
  ok('Destaque é o livro lido por último (mesmo vindo depois na ordem alfabética)', /Livro Recente/.test(h), h);
  const txt = await p.locator('main').innerText();
  const m = txt.match(/termina em ~(\d+) dias?/);
  ok('Previsão usa o ritmo desde que começou (20 páginas em 2 dias → ~8 dias)', !!m && Number(m[1]) >= 7 && Number(m[1]) <= 9, m?.[0]);
  await p.getByRole('button', { name: 'Livro Antigo', exact: true }).first().click().catch(() => {});
  await p.waitForTimeout(400);
  ok('Dá para trocar de livro no destaque', /Livro Antigo/.test(await p.locator('main h1, main h2').first().innerText()));
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
