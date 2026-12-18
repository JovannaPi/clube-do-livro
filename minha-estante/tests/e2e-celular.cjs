// Celular (Pixel 5): sem rolagem lateral, botões dentro da tela, textos sem corte, alvos de toque e peso inicial.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const ano = new Date().getFullYear(); const hoje = new Date().toISOString().slice(0, 10);
const L = {}; for (let i = 0; i < 30; i++) { const st = i < 3 ? 'lendo' : i < 10 ? 'lido' : 'quero_ler'; L['l' + i] = { titulo: 'Livro número ' + i, autor: 'Autor', status: st, paginas: 200, paginasLidas: st === 'lendo' ? 40 : undefined, dataInicio: st !== 'quero_ler' ? ano + '-02-01' : undefined, dataFim: st === 'lido' ? ano + '-03-05' : undefined, nota: st === 'lido' ? 8 : undefined, criadoEm: ano + '-01-01T10:00:00Z', registros: st === 'lendo' ? [{ data: hoje, paginas: 10 }] : undefined }; }
const seed = { estante_livros: L, estante_frases: {}, estante_config: { meta: { ano, meta: 24, metaMensal: 3 } } };
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + (d ? ' · ' + d : '')); if (!c) f++; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 5'] }); const p = await ctx.newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(s => localStorage.setItem('estante-mock-db', JSON.stringify(s)), seed);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(1500);
  const baixados = await p.evaluate(() => performance.getEntriesByType('resource').map(r => r.name));
  ok('Imagem do cabeçalho (só desktop) não é baixada no celular', !baixados.some(u => u.includes('ex-libris-pequeno')));
  const kb = await p.evaluate(() => Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0) / 1024));
  ok('Peso inicial razoável (< 400 kB)', kb < 400, kb + ' kB');
  const dots = await p.evaluate(() => [...document.querySelectorAll('.stack-dots button')].map(e => { const a = getComputedStyle(e, '::after'); return Math.round(e.getBoundingClientRect().width + 2 * Math.abs(parseFloat(a.top))); }));
  ok('Pontinhos do carrossel com área de toque ≥ 36 px', dots.length > 0 && dots.every(w => w >= 36), dots.join(','));
  const pequenos = async () => p.evaluate(() => [...document.querySelectorAll('button, a[href], select, textarea, input:not([type=hidden]):not([type=checkbox])')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44) && !e.closest('.stack-dots, .spine-wrap, .heat') && !(e.classList.contains('spine') && r.height >= 44); }).map(e => (e.className + ' ' + (e.getAttribute('aria-label') || e.textContent || '')).trim().slice(0, 30)));
  const letrasPequenas = async () => p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1) && parseFloat(getComputedStyle(e).fontSize) < 12 && !e.closest('svg, .cover, .carimbo, .carimbo-grande, .spine, .capa-badge, .selo'); }).map(e => e.className.toString().slice(0, 30)));
  for (const aba of ['Início', 'Estante', 'Coleções', 'Frases', 'Stats']) {
    await p.locator('.tabbar').getByRole('button', { name: aba }).click(); await p.waitForTimeout(700);
    { const pq = await pequenos(); ok(`${aba}: botões com pelo menos 44 px`, pq.length === 0, pq.join('|')); const lp = await letrasPequenas(); ok(`${aba}: textos com pelo menos 12 px`, lp.length === 0, lp.join('|')); }
    ok(`${aba}: sem rolagem lateral`, await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), '');
  }
  await p.locator('.tabbar').getByRole('button', { name: 'Estante' }).click(); await p.waitForTimeout(500);
  await p.locator('.spine').nth(5).click(); await p.waitForSelector('.sheet'); await p.waitForTimeout(600);
  const fora = await p.evaluate(() => { const w = innerWidth; return [...document.querySelectorAll('.sheet button, .sheet input')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > w + 0.5; }).map(e => (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 20)); });
  ok('Ficha: nenhum botão passa da borda da tela', fora.length === 0, fora.join('|'));
  const cortados = await p.evaluate(() => [...document.querySelectorAll('.sheet .seg button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
  ok('Ficha: textos dos status não ficam cortados', cortados.length === 0, cortados.join('|'));
  { const pq = await pequenos(); ok('Ficha: botões com pelo menos 44 px', pq.length === 0, pq.join('|')); }
  ok('Ficha: quatro status visíveis', await p.locator('.sheet .seg button').count() === 4);
  await p.getByRole('button', { name: 'Fechar' }).click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: /Novo título/ }).first().click(); await p.waitForTimeout(600);
  const fora2 = await p.evaluate(() => [...document.querySelectorAll('.sheet button, .sheet input, .modal button, [role=dialog] button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 0.5; }).length);
  { const pq = await pequenos(); ok('Formulário: botões com pelo menos 44 px', pq.length === 0, pq.join('|')); }
  ok('Formulário de novo livro cabe na tela', fora2 === 0);
  ok('Sem erros de página', erros.length === 0, erros.join('|'));
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
