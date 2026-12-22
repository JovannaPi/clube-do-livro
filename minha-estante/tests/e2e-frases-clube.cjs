// Frases favoritas escritas no clube também aparecem na aba Frases da estante (sem repetir, sem apagar).
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const ano = new Date().getFullYear();
const seed = { estante_livros: {}, estante_frases: {
  f1: { texto: 'Frase só da estante.', livro: 'Meu Livro', criadoEm: '2026-01-02T10:00:00Z' },
  f2: { texto: 'Frase repetida nos dois.', livro: 'Orgulho e Preconceito', criadoEm: '2026-01-01T10:00:00Z' } },
  estante_config: { meta: { ano, meta: 12 } } };
const clube = { uid: 'eu', capitulos: { A: 5 }, docs: [{ id: 'A', titulo: 'Orgulho e Preconceito', autor: 'Austen', status: 'lendo', leitorAtualUid: 'eu', totalCapitulos: 20 }],
  frases: [{ livroId: 'A', cap: 3, texto: 'Frase do capítulo três.' }, { livroId: 'A', cap: 4, texto: 'Frase repetida nos dois.' }] };
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + (d ? ' · ' + d : '')); if (!c) f++; };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(([s, c]) => { if (!localStorage.getItem('estante-mock-db')) { localStorage.setItem('estante-mock-db', JSON.stringify(s)); localStorage.setItem('estante-mock-clube', JSON.stringify(c)); } }, [seed, clube]);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(700);
  await p.locator('.nav').getByRole('button', { name: /Frases/ }).click(); await p.waitForTimeout(500);
  ok('Sem conexão: só as 2 frases da estante', (await p.locator('.quote-card').count()) === 2);
  await p.getByRole('button', { name: 'Conectar ao clube do livro' }).click();
  await p.getByLabel('E-mail do calendário').fill('eu@teste.com'); await p.getByLabel('Senha').fill('certa');
  await p.getByRole('button', { name: 'Conectar', exact: true }).click(); await p.waitForTimeout(800);
  const txt = await p.locator('.quote-grid').innerText();
  ok('Conectado: a frase do clube aparece, marcada "do clube" e com o capítulo', /Frase do capítulo três/.test(txt) && /cap\. 3/.test(txt) && /do clube/.test(txt));
  ok('Frase repetida não duplica (2 da estante + 1 do clube = 3)', (await p.locator('.quote-card').count()) === 3, String(await p.locator('.quote-card').count()));
  const cardClube = p.locator('.quote-card', { hasText: 'Frase do capítulo três' });
  ok('Frase do clube não tem botão de remover', (await cardClube.getByRole('button', { name: 'Remover frase' }).count()) === 0);
  ok('Frase da estante continua com botão de remover', (await p.locator('.quote-card', { hasText: 'Frase só da estante' }).getByRole('button', { name: 'Remover frase' }).count()) === 1);
  ok('Sem erros de página', erros.length === 0, erros.join('|'));
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
