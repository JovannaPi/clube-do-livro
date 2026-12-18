// Passaporte literário, carimbo redondo nas capas e lombadas com tipografias alternadas.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const OUT = process.env.SHOTS_DIR || '/tmp/';
const ano = new Date().getFullYear();
const seed = { estante_livros: {
  a: { titulo: 'Duna', autor: 'H', status: 'lido', nota: 10, paginas: 680, dataFim: ano + '-02-05', criadoEm: ano + '-02-01T10:00:00Z' },
  b: { titulo: 'Quero Fav', autor: 'Y', status: 'quero_ler', favorito: true, paginas: 100, criadoEm: ano + '-02-01T10:00:00Z' },
  c: { titulo: 'Outro', autor: 'Z', status: 'quero_ler', paginas: 100, criadoEm: ano + '-02-01T10:00:00Z' } },
  estante_frases: {}, estante_config: { meta: { ano, meta: 12 } } };
let f = 0; const ok = (n, c) => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n); if (!c) f++; };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Estante' }).first().click(); await p.waitForTimeout(500);
  const fam = await p.locator('.spine-title').evaluateAll(els => new Set(els.map(e => getComputedStyle(e).textTransform + getComputedStyle(e).fontWeight)).size);
  ok('Lombadas renderizam', await p.locator('.spine').count() === 3);
  await p.getByRole('button', { name: 'Capas' }).click(); await p.waitForTimeout(400);
  ok('Carimbo LIDO redondo', await p.locator('.carimbo:not(.carimbo-fav)').first().evaluate(e => getComputedStyle(e).borderRadius.includes('50%')));
  ok('Selo FAVORITO em quero-ler favorito', await p.locator('.carimbo-fav').count() === 1);
  await p.getByRole('button', { name: 'Estatísticas' }).first().click(); await p.waitForTimeout(700);
  const pass = p.getByRole('region', { name: 'Passaporte literário' });
  ok('Passaporte visível', await pass.isVisible());
  ok('Mostra 3 de 10 (primeiro, tijolão, nota dez)', await pass.getByText(/3 de 10 carimbos/).isVisible());
  ok('Carimbo "Tijolão" ganho com data', /conquistado em/.test(await pass.getByLabel(/^Tijolão/).getAttribute('aria-label')));
  ok('Maratona ainda bloqueada', /ainda não conquistado/.test(await pass.getByLabel(/^Maratona/).getAttribute('aria-label')));
  await pass.scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + 'passaporte.png' });
  ok('Sem erros de página', erros.length === 0);
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
