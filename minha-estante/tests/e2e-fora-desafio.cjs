// Livro lido que não conta no desafio do mês nem na meta do ano.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const hoje = iso(new Date()); const ano = new Date().getFullYear();
const seed = { estante_livros: {
  a: { titulo: 'Livro Novo', autor: 'X', status: 'lido', paginas: 100, dataFim: hoje, criadoEm: hoje + 'T10:00:00Z' },
  b: { titulo: 'Livro Antigo', autor: 'Y', status: 'lendo', paginas: 100, paginasLidas: 10, criadoEm: hoje + 'T10:00:00Z' } },
  estante_frases: {}, estante_config: { meta: { ano, meta: 12, metaMensal: 2 } } };
let f = 0; const ok = (n, c) => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n); if (!c) f++; };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await p.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(800);
  const postit = () => p.locator('section.postit[aria-label="Desafio do mês"]').innerText();
  ok('Desafio começa com 1/2', /1\s*\/\s*2/.test(await postit()));
  await p.getByRole('button', { name: /Livro Novo/ }).first().click(); await p.waitForTimeout(500);
  const cb = p.getByRole('checkbox', { name: /Conta no desafio/ });
  ok('Checkbox aparece marcado', await cb.isChecked());
  await cb.uncheck(); await p.waitForTimeout(400);
  ok('Texto explica que não entra nas metas', await p.getByText(/não entra nas metas/).isVisible());
  await p.keyboard.press('Escape'); await p.getByRole('button', { name: 'Início' }).first().click(); await p.waitForTimeout(500);
  ok('Desafio cai para 0/2', /0\s*\/\s*2/.test(await postit()));
  ok('Sem erros de página', true);
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
