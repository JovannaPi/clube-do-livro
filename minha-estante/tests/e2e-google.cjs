// Google Books como segunda fonte: complementa a busca e completa livros importados sem capa/autor.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const ano = new Date().getFullYear();
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const CORS = { 'access-control-allow-origin': '*' };
const json = (r, o, status = 200) => r.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(o) });
const GOOGLE = {
  casmurro: { id: 'G1', volumeInfo: { title: 'Dom Casmurro', authors: ['Machado de Assis'], publishedDate: '1899-01-01', pageCount: 256, categories: ['Fiction / Romance'], description: '<p>Bentinho conta a <b>sua</b> vida e a duvida de Capitu, a menina que conheceu na infância.</p>', imageLinks: { thumbnail: 'http://books.google.com/books/content?id=G1&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api' } } },
};
async function mock(page, { ol = 'ok', g = 'ok' } = {}) {
  await page.route('**/openlibrary.org/search.json*', r => {
    if (ol === 'erro') return json(r, {}, 503);
    const q = (new URL(r.request().url()).searchParams.get('q') || '').toLowerCase();
    // o Open Library acha o título, mas sem capa, páginas ou sinopse
    json(r, { docs: q.includes('casmurro') ? [{ key: '/works/OL1W', title: 'Dom Casmurro', author_name: ['Machado de Assis'], first_publish_year: 1899, subject: ['Romance'] }] : [] });
  });
  await page.route('**/openlibrary.org/works/*.json', r => json(r, {}));
  await page.route('**/www.googleapis.com/books/**', r => {
    if (g === 'erro') return json(r, { error: { code: 429 } }, 429);
    const q = (new URL(r.request().url()).searchParams.get('q') || '').toLowerCase();
    json(r, q.includes('casmurro') ? { items: [GOOGLE.casmurro] } : q.includes('nenhum') || q.includes('inexistente') ? {} : { items: [] });
  });
  await page.route('**/covers.openlibrary.org/**', r => r.fulfill({ status: 200, headers: CORS, contentType: 'image/png', body: PNG }));
  await page.route('**/books.google.com/**', r => r.fulfill({ status: 200, headers: CORS, contentType: 'image/png', body: PNG }));
}
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + (d ? ' · ' + d : '')); if (!c) f++; };
const bd = p => p.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-db')).estante_livros);
async function nova(b, seed, modos) {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  p.erros = []; p.on('pageerror', e => p.erros.push(e.message)); p.on('dialog', d => d.accept());
  await mock(p, modos);
  await p.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(700); return p;
}
const vazio = { estante_livros: {}, estante_frases: {}, estante_config: { meta: { ano, meta: 12 } } };
const novoLivro = async (p, q) => {
  await p.getByRole('button', { name: 'Estante' }).first().click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: /Novo título/ }).first().click();
  await p.getByPlaceholder('Título ou autor…').fill(q); await p.keyboard.press('Enter');
};
(async () => {
  const b = await chromium.launch();

  // ── busca: Open Library + Google
  let p = await nova(b, vazio);
  await novoLivro(p, 'dom casmurro'); await p.waitForSelector('.resultado-busca');
  ok('Mescla: um único resultado (mesmo livro nas duas fontes)', await p.locator('.resultado-busca').count() === 1);
  await p.locator('.resultado-busca').first().click(); await p.waitForTimeout(600);
  ok('Páginas vieram do Google (256)', await p.locator('input[type=number]').evaluateAll(els => els.some(e => e.value === '256')));
  ok('Sinopse vinda do Google, sem marcas HTML', /Bentinho conta a sua vida/.test(await p.getByLabel('Sinopse').inputValue()) && !/<b>|<p>/.test(await p.getByLabel('Sinopse').inputValue()));
  await p.getByRole('button', { name: /Guardar|Salvar|Adicionar/ }).last().click(); await p.waitForTimeout(700);
  const salvo = Object.values(await bd(p))[0];
  ok('Livro salvo com capa em https sem o "curl"', salvo?.capaUrl?.startsWith('https://books.google.com/') && !salvo.capaUrl.includes('edge=curl'), salvo?.capaUrl);
  ok('Autor, ano e páginas salvos', salvo?.autor === 'Machado de Assis' && salvo?.paginas === 256);
  ok('Sem erros de página (busca)', p.erros.length === 0, p.erros.join('|'));

  // ── uma fonte fora do ar
  p = await nova(b, vazio, { g: 'erro' });
  await novoLivro(p, 'dom casmurro'); await p.waitForSelector('.resultado-busca');
  ok('Google fora do ar: resultados do Open Library aparecem, sem erro', await p.locator('.resultado-busca').count() === 1 && await p.getByText(/Não consegui buscar/).count() === 0);
  p = await nova(b, vazio, { ol: 'erro' });
  await novoLivro(p, 'dom casmurro'); await p.waitForSelector('.resultado-busca');
  ok('Open Library fora do ar: resultado do Google aparece', await p.locator('.resultado-busca').count() === 1);
  p = await nova(b, vazio, { ol: 'erro', g: 'erro' });
  await novoLivro(p, 'dom casmurro');
  ok('As duas fora do ar: mensagem de erro amigável', await p.getByText(/Não consegui buscar/).waitFor({ timeout: 8000 }).then(() => true, () => false));

  // ── completar livros importados
  const L = {
    a: { titulo: 'Dom Casmurro', status: 'quero_ler', paginas: 300, criadoEm: ano + '-01-01T10:00:00Z' },
    b: { titulo: 'Livro Inexistente', status: 'quero_ler', criadoEm: ano + '-01-01T10:00:00Z' },
    c: { titulo: 'Completo', autor: 'Eu', capaUrl: 'https://books.google.com/x.png', sinopse: 'Uma sinopse que eu mesma escrevi.', paginas: 100, status: 'lido', criadoEm: ano + '-01-01T10:00:00Z' },
    d: { titulo: 'Exemplo', status: 'quero_ler', exemplo: true, criadoEm: ano + '-01-01T10:00:00Z' },
  };
  p = await nova(b, { ...vazio, estante_livros: L });
  await p.getByRole('button', { name: 'Estante' }).first().click(); await p.waitForTimeout(600);
  const btn = p.getByRole('button', { name: /^Completar dados \(/ });
  ok('Botão conta só os 2 livros incompletos (não o completo nem o de exemplo)', /\(2\)/.test(await btn.innerText()));
  await btn.click(); await p.waitForSelector('text=/Pronto:/', { timeout: 15000 });
  const r = await bd(p);
  ok('Dom Casmurro completado (autor, capa, sinopse)', r.a.autor === 'Machado de Assis' && r.a.capaUrl?.includes('books.google.com') && /Bentinho/.test(r.a.sinopse));
  ok('Páginas que você digitou (300) não foram sobrescritas', r.a.paginas === 300);
  ok('Livro sem resultado fica como estava, marcado como já procurado', r.b.capaUrl === undefined && r.b.autor === undefined && !!r.b.buscouDadosEm);
  ok('Livro completo não foi alterado', r.c.autor === 'Eu' && r.c.sinopse === 'Uma sinopse que eu mesma escrevi.' && r.c.buscouDadosEm === undefined);
  ok('Resumo: 1 completado, 1 sem resultado', /1 livro completado, 1 sem resultado/.test(await p.getByRole('status').first().innerText()));
  ok('Botão some quando não há mais o que completar', await btn.count() === 0);

  // ── completar um livro pela ficha
  const L2 = { a: { titulo: 'Dom Casmurro', status: 'quero_ler', criadoEm: ano + '-01-01T10:00:00Z' } };
  p = await nova(b, { ...vazio, estante_livros: L2 });
  await p.getByRole('button', { name: 'Estante' }).first().click(); await p.waitForTimeout(500);
  await p.getByRole('button', { name: 'Dom Casmurro', exact: true }).first().click(); await p.waitForTimeout(500);
  await p.getByRole('button', { name: 'Completar dados', exact: true }).click(); await p.waitForTimeout(1200);
  ok('Ficha: avisa o que completou', await p.getByText(/Completei: .*capa/).isVisible());
  ok('Ficha: botão some depois de completar', await p.getByRole('button', { name: 'Completar dados', exact: true }).count() === 0);
  p = await nova(b, { ...vazio, estante_livros: L2 }, { ol: 'erro', g: 'erro' });
  await p.getByRole('button', { name: 'Estante' }).first().click(); await p.waitForTimeout(500);
  await p.getByRole('button', { name: 'Dom Casmurro', exact: true }).first().click(); await p.waitForTimeout(500);
  await p.getByRole('button', { name: 'Completar dados', exact: true }).click(); await p.waitForTimeout(1200);
  ok('Ficha: fontes fora do ar → mensagem e nada gravado', await p.getByText(/fora do ar/).isVisible() && (await bd(p)).a.buscouDadosEm === undefined);
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
