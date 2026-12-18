/* Testes das funções: busca de livros, coleções, desafio/sequência/lembretes e fuso horário. */
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const OUT = process.env.SHOTS_DIR || require('os').tmpdir() + '/estante-shots/';
require('fs').mkdirSync(OUT, { recursive: true });
const iso = d => { const m = String(d.getMonth()+1).padStart(2,'0'), dd = String(d.getDate()).padStart(2,'0'); return `${d.getFullYear()}-${m}-${dd}`; };
const dias = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const mesAtual = iso(new Date()).slice(0, 7);
const seed = {
  estante_livros: {
    a1: { titulo: 'A Vilã Reencarnada', autor: 'Leticia Sousa', genero: 'Otome Isekai', status: 'lendo', paginas: 320, paginasLidas: 140, criadoEm: dias(30)+'T10:00:00Z', dataInicio: dias(10), registros: [{data:dias(1),paginas:40},{data:dias(2),paginas:30},{data:dias(5),paginas:70}] },
    a2: { titulo: 'Crônicas de Gelo', autor: 'Marina Alves', genero: 'Fantasia', status: 'lido', nota: 9, paginas: 480, dataInicio: dias(5), dataFim: iso(new Date()), criadoEm: dias(60)+'T10:00:00Z' },
    a3: { titulo: 'Livro Esquecido', autor: 'Fulano', status: 'lendo', paginas: 200, paginasLidas: 30, criadoEm: dias(60)+'T10:00:00Z', dataInicio: dias(45) },
    a4: { titulo: 'Harry Potter 1', autor: 'J.K. Rowling', genero: 'Fantasia', status: 'quero_ler', criadoEm: dias(4)+'T10:00:00Z' },
    a5: { titulo: 'Harry Potter 2', autor: 'J.K. Rowling', genero: 'Fantasia', status: 'quero_ler', criadoEm: dias(3)+'T10:00:00Z' },
  },
  estante_frases: {}, estante_config: { meta: { ano: new Date().getFullYear(), meta: 12 } },
};
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const CORS = { 'access-control-allow-origin': '*' };
async function mockOL(page, modo = 'ok') {
  await page.route('**/www.googleapis.com/books/**', r => r.fulfill({ status: 503, headers: CORS, body: '{}' }));
  await page.route('**/openlibrary.org/search.json*', r => {
    if (modo === 'erro') return r.fulfill({ status: 503, headers: CORS, body: '{}' });
    const q = new URL(r.request().url()).searchParams.get('q');
    const docs = q.toLowerCase().includes('nada') ? [] : [
      { key: '/works/OL1W', title: 'O Hobbit', author_name: ['J.R.R. Tolkien'], first_publish_year: 1937, number_of_pages_median: 310, cover_i: 111, subject: ['Fantasy fiction', 'Dragons'] },
      { key: '/works/OL2W', title: 'O Hobbit (edição anotada)', author_name: ['J.R.R. Tolkien'], first_publish_year: 2002, cover_i: 222, subject: ['Fantasy'] },
    ];
    r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: JSON.stringify({ docs }) });
  });
  await page.route('**/openlibrary.org/works/*.json', r => r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: JSON.stringify({ description: { type: '/type/text', value: 'Bilbo Bolseiro vive uma aventura inesperada.\r\n\r\n([source][1])\r\n\r\n[1]: http://x' } }) }));
  await page.route('**/covers.openlibrary.org/**', r => r.fulfill({ status: 200, headers: CORS, contentType: 'image/png', body: PNG }));
}
const lerDb = page => page.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-db')));

(async () => {
  const browser = await chromium.launch();
  const res = []; const ok = (n, c, extra = '') => res.push([c ? 'PASS' : 'FAIL', n, extra]);
  const errors = [];
  const novo = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await page.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
    return { ctx, page };
  };
  const nav = (page, nome) => page.locator('.nav').getByRole('button', { name: nome }).click();

  // ── Busca de livros ──
  {
    const { page } = await novo(); await mockOL(page);
    await page.goto(BASE); await page.waitForSelector('.hero');
    await page.getByRole('button', { name: /Novo título/ }).first().click();
    await page.getByPlaceholder('Título ou autor…').fill('hobbit'); await page.keyboard.press('Enter');
    await page.waitForSelector('.resultado-busca');
    ok('Busca lista 2 resultados', (await page.locator('.resultado-busca').count()) === 2);
    await page.screenshot({ path: OUT + 'n1-busca.png' });
    await page.locator('.resultado-busca').first().click();
    await page.waitForFunction(() => document.querySelector('#f-x, input[value="O Hobbit"]'));
    const val = async l => page.getByLabel(l).first().inputValue();
    ok('Preenche título e autor', (await val(/^Título/)) === 'O Hobbit' && (await val(/^Autor/)) === 'J.R.R. Tolkien');
    ok('Preenche capa, páginas e gênero', (await val(/URL da capa/)).includes('covers.openlibrary.org/b/id/111-L.jpg') && (await page.locator('label.field', { hasText: 'Tamanho' }).locator('input').inputValue()) === '310' && (await val(/^Gênero/)) === 'Fantasia');
    ok('Preenche sinopse sem lixo "([source]"', (await val(/^Sinopse/)) === 'Bilbo Bolseiro vive uma aventura inesperada.');
    await page.getByRole('button', { name: 'Salvar na estante' }).click(); await page.waitForTimeout(600);
    const db = await lerDb(page); const h = Object.values(db.estante_livros).find(l => l.titulo === 'O Hobbit');
    ok('Livro da busca é salvo com capa', !!h && h.capaUrl.includes('111') && h.paginas === 310);
    // sem resultados
    await page.getByRole('button', { name: /Novo título/ }).first().click();
    await page.getByPlaceholder('Título ou autor…').fill('nada aqui'); await page.keyboard.press('Enter');
    await page.getByText('Nada encontrado').waitFor({ timeout: 5000 }).catch(() => {});
    ok('Mensagem para busca sem resultados', await page.getByText('Nada encontrado').isVisible());
  }
  {
    const { page } = await novo(); await mockOL(page, 'erro');
    await page.goto(BASE); await page.waitForSelector('.hero');
    await page.getByRole('button', { name: /Novo título/ }).first().click();
    await page.getByPlaceholder('Título ou autor…').fill('hobbit'); await page.keyboard.press('Enter');
    await page.getByText('Não consegui buscar agora').waitFor({ timeout: 5000 }).catch(() => {});
    ok('Erro da API mostra aviso e permite digitar à mão', await page.getByText('Não consegui buscar agora').isVisible());
    await page.getByLabel(/^Título/).fill('Manual'); 
    ok('Formulário continua utilizável após erro', await page.getByRole('button', { name: 'Salvar na estante' }).isEnabled());
  }

  // ── Coleções ──
  {
    const { page } = await novo();
    await page.goto(BASE); await page.waitForSelector('.hero');
    await nav(page, 'Coleções'); await page.waitForTimeout(500);
    ok('Estado vazio de coleções', await page.getByText('Nenhuma coleção ainda').isVisible());
    await page.getByRole('button', { name: /Nova coleção/ }).first().click();
    await page.getByLabel(/^Nome/).fill('Harry Potter');
    await page.getByRole('button', { name: 'Criar coleção' }).click(); await page.waitForTimeout(500);
    ok('Coleção criada aparece', (await page.locator('.colecao-card').count()) === 1);
    await page.getByRole('button', { name: /Nova coleção/ }).first().click();
    await page.getByLabel(/^Nome/).fill('harry potter');
    ok('Nome repetido é bloqueado', await page.getByText('Já existe uma coleção').isVisible() && await page.getByRole('button', { name: 'Criar coleção' }).isDisabled());
    await page.keyboard.press('Escape');
    await page.locator('.colecao-card').click(); await page.waitForTimeout(400);
    await page.getByRole('button', { name: /Adicionar livros/ }).first().click();
    await page.getByRole('checkbox', { name: /Harry Potter 1/ }).click();
    await page.getByRole('checkbox', { name: /Harry Potter 2/ }).click(); await page.waitForTimeout(400);
    ok('Seletor marca os livros', (await page.getByRole('checkbox', { checked: true }).count()) === 2);
    await page.screenshot({ path: OUT + 'n2-seletor.png' });
    await page.getByRole('button', { name: 'Pronto' }).click(); await page.waitForTimeout(400);
    ok('Coleção mostra 2 livros', (await page.locator('.grid-capas .capa-item').count()) === 2);
    await page.screenshot({ path: OUT + 'n3-colecao.png' });
    // detalhe: alternar coleção
    await page.locator('.capa-item', { hasText: 'Harry Potter 2' }).click(); await page.waitForTimeout(500);
    const chip = page.locator('.sheet').getByRole('button', { name: 'Harry Potter', exact: true });
    ok('Detalhe mostra a coleção marcada', (await chip.getAttribute('aria-pressed')) === 'true');
    await chip.click(); await page.waitForTimeout(400);
    ok('Desmarcar remove o livro da coleção', (await chip.getAttribute('aria-pressed')) === 'false');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    ok('Grade da coleção atualiza (1 livro)', (await page.locator('.grid-capas .capa-item').count()) === 1);
    // renomear
    await page.getByRole('button', { name: 'Renomear coleção' }).click();
    await page.getByLabel(/^Nome/).fill('Bruxos'); await page.getByRole('button', { name: 'Salvar', exact: true }).click(); await page.waitForTimeout(400);
    ok('Renomear funciona', await page.getByRole('heading', { name: 'Bruxos' }).isVisible());
    // filtro na estante
    await nav(page, 'Estante'); await page.waitForTimeout(400);
    await page.getByText('Gêneros, séries, tags e coleções').click();
    await page.getByRole('button', { name: /^Bruxos/ }).click(); await page.waitForTimeout(400);
    ok('Filtro por coleção na estante = 1', (await page.locator('.spine').count()) === 1);
    // excluir
    await nav(page, 'Coleções'); await page.locator('.colecao-card').click();
    page.once('dialog', d => d.accept());
    await page.getByRole('button', { name: 'Excluir coleção' }).click(); await page.waitForTimeout(600);
    const db = await lerDb(page);
    ok('Excluir apaga a coleção e mantém os livros', Object.keys(db.estante_colecoes || {}).length === 0 && Object.keys(db.estante_livros).length === 5);
    ok('Excluir limpa o vínculo nos livros', Object.values(db.estante_livros).every(l => !l.colecoes));
  }

  // ── Desafios, sequência e lembretes ──
  {
    const { page } = await novo();
    await page.goto(BASE); await page.waitForSelector('.hero'); await page.waitForTimeout(800);
    ok('Sequência atual = 2 dias (ontem e anteontem)', await page.locator('[aria-label="Sequência de leitura"] .n').innerText().then(t => t.startsWith('2')));
    ok('Lembrete: manter a sequência', await page.getByText(/manter sua sequência de/).isVisible());
    ok('Lembrete: livro parado há 45 dias', await page.getByText(/Livro Esquecido.*parado há 45 dias/).isVisible());
    await page.screenshot({ path: OUT + 'n4-inicio-lembretes.png' });
    await page.getByRole('button', { name: 'Editar desafio do mês' }).click();
    await page.getByRole('button', { name: 'Criar desafio' }).click(); await page.waitForTimeout(500);
    ok('Desafio do mês criado (1 de 1 já concluído)', await page.getByRole('region', { name: 'Desafio do mês' }).innerText().then(t => t.includes('1/1') && t.includes('cumprido')));
    await page.getByLabel('Aumentar desafio do mês').click(); await page.waitForTimeout(400);
    ok('Desafio aumenta para 2 e mostra o que falta', await page.getByRole('region', { name: 'Desafio do mês' }).innerText().then(t => t.includes('1/2') && t.includes('Faltam 1 livro')));
    await page.getByLabel('Dispensar por 7 dias').first().click(); await page.waitForTimeout(300);
    ok('Dispensar esconde o lembrete', !(await page.getByText(/Livro Esquecido.*parado/).isVisible().catch(() => false)));
    await page.reload(); await page.waitForSelector('.hero'); await page.waitForTimeout(600);
    ok('Dispensa persiste após recarregar', !(await page.getByText(/Livro Esquecido.*parado/).isVisible().catch(() => false)));
    const db = await lerDb(page);
    ok('Desafio mensal salvo na meta', db.estante_config.meta.metaMensal === 2 && db.estante_config.meta.meta === 12);
  }

  // ── Fuso horário: 23h30 em Fortaleza (UTC-3) ainda é "hoje" local ──
  {
    const { ctx, page } = await novo({ timezoneId: 'America/Fortaleza' });
    await page.addInitScript(() => { const d = JSON.parse(localStorage.getItem('estante-mock-db')); d.estante_livros.a1.registros = []; localStorage.setItem('estante-mock-db', JSON.stringify(d)); });
    await page.clock.setFixedTime(new Date('2026-12-17T02:30:00Z')); // 16/12 23:30 local
    await page.goto(BASE); await page.waitForSelector('.hero');
    await page.locator('.hero').getByLabel('Quanto já li').fill('200'); await page.locator('.hero').getByLabel('Quanto já li').blur(); await page.waitForTimeout(600);
    const db = await lerDb(page); const a1 = db.estante_livros.a1;
    ok('Registro às 23h30 usa a data LOCAL (2026-12-16), não UTC', a1.registros.length === 1 && a1.registros[0].data === '2026-12-16' && a1.registros[0].paginas === 60, JSON.stringify(a1.registros));
    await ctx.close();
  }

  const relevantes = errors.filter(e => !/Failed to load resource/i.test(e));
  ok('Sem erros de console', relevantes.length === 0, relevantes.join(' | '));
  await browser.close();
  res.forEach(r => console.log(r.join(' · ')));
  console.log(res.filter(r => r[0] === 'FAIL').length + ' falhas de ' + res.length);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
