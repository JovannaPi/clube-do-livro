// Estados vazios, nome sugerido em coleções e livros de exemplo (modo mock, porta 3111).
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const OUT = process.env.SHOTS_DIR || '/tmp/';
let falhas = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + ' · ' + d); if (!c) falhas++; };
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })).newPage();
  const erros = []; page.on('pageerror', e => erros.push(e.message));
  page.on('dialog', d => d.accept());
  await page.goto(BASE); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Estante' }).first().click(); await page.waitForTimeout(600);
  ok('Estante vazia ilustrada', await page.locator('.spine-fantasma').count() === 3 && await page.getByText('primeira lombada').first().isVisible());
  await page.screenshot({ path: OUT + 'v1-estante-vazia.png' });
  await page.getByRole('button', { name: 'Coleções' }).first().click(); await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + 'v2-colecoes-vazias.png' });
  await page.getByRole('button', { name: /Usar nome Emprestados/ }).click();
  ok('Nome sugerido pré-preenchido', (await page.getByLabel(/Nome/).first().inputValue()) === 'Emprestados');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Frases' }).first().click(); await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + 'v3-frases-vazias.png' });
  await page.locator('.convite-frase').click();
  ok('Convite abre o formulário de frase', await page.locator('.dialog, .sheet').first().isVisible());
  await page.keyboard.press('Escape');
  ok('Botão de exemplos não existe mais', await page.getByText('Popular com livros de exemplo').count() === 0);
  ok('Sem erros de console', erros.length === 0, erros.join('|'));
  console.log(falhas + ' falhas'); await b.close();
})();
