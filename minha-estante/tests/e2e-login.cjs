// Login da estante: sem entrar, ninguém vê os livros; senha errada avisa; senha certa entra; sair volta à tela de entrada.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const seed = { estante_livros: { a: { titulo: 'Livro Secreto', autor: 'X', status: 'lendo', paginas: 300, paginasLidas: 100, criadoEm: '2026-01-01T10:00:00Z' } }, estante_frases: {}, estante_config: { meta: { ano: new Date().getFullYear(), meta: 12 } } };
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + (d ? ' · ' + d : '')); if (!c) f++; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage(); const erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(600);
  ok('Logada: a estante aparece com o livro', /Livro Secreto/.test(await p.locator('main').innerText()));
  await p.getByRole('button', { name: 'Sair da conta' }).click(); await p.waitForTimeout(500);
  ok('Depois de sair: aparece a tela de entrada', await p.getByRole('form', { name: 'Entrar na estante' }).isVisible());
  ok('Depois de sair: nenhum livro fica na tela', !/Livro Secreto/.test(await p.locator('body').innerText()));
  await p.reload(); await p.waitForTimeout(800);
  ok('Recarregando continua deslogada', await p.getByRole('form', { name: 'Entrar na estante' }).isVisible());
  await p.getByLabel('E-mail').fill('a@b.com'); await p.getByLabel('Senha').fill('errada'); await p.getByRole('button', { name: 'Entrar' }).click(); await p.waitForTimeout(400);
  ok('Senha errada mostra aviso e não entra', /não conferem/.test(await p.locator('form [role=alert]').innerText()) && !/Livro Secreto/.test(await p.locator('body').innerText()));
  await p.getByLabel('Senha').fill('certa'); await p.getByRole('button', { name: 'Entrar' }).click(); await p.waitForSelector('.brand-name'); await p.waitForTimeout(600);
  ok('Senha certa entra e os livros voltam', /Livro Secreto/.test(await p.locator('main').innerText()));
  ok('Sem erros de página', erros.length === 0, erros.join('|'));
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
