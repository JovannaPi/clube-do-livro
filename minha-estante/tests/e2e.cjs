const { chromium } = require('playwright');
const OUT = process.env.SHOTS_DIR || require('os').tmpdir() + '/estante-shots/';
require('fs').mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const hoje = new Date(); const iso = d => d.toISOString().split('T')[0];
const dias = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const seed = {
  estante_livros: {
    a1: { titulo: 'A Vilã Reencarnada', autor: 'Leticia Sousa', genero: 'Otome Isekai', status: 'lendo', paginas: 320, paginasLidas: 140, tipoProgresso: 'paginas', serie: 'O Segredo da Duquesa', volume: 2, criadoEm: dias(30)+'T10:00:00Z', dataInicio: dias(10), registros: [{data:dias(1),paginas:40},{data:dias(2),paginas:30},{data:dias(5),paginas:70}], tags:['releitura'] },
    a2: { titulo: 'Crônicas de Gelo', autor: 'Marina Alves', genero: 'Fantasia', status: 'lido', nota: 9, paginas: 480, paginasLidas: 480, criadoEm: dias(60)+'T10:00:00Z', dataInicio: dias(40), dataFim: dias(30), favorito: true, resenha: 'Teorias sobre o final...\nAmei.', registros: [{data:dias(33),paginas:100}] },
    a3: { titulo: 'O Último Farol', autor: 'Marina Alves', genero: 'Mistério', status: 'lido', nota: 7, paginas: 250, criadoEm: dias(20)+'T10:00:00Z', dataInicio: dias(15), dataFim: dias(12) },
    a4: { titulo: 'Hábitos Atômicos', autor: 'James Clear', genero: 'Não-ficção', status: 'quero_ler', paginas: 300, criadoEm: dias(5)+'T10:00:00Z', tags:['indicação'], capaUrl: 'https://invalid.example/x.jpg' },
    a5: { titulo: 'Torre de Marfim', autor: 'Lia Campos', genero: 'Romance', status: 'quero_ler', criadoEm: dias(4)+'T10:00:00Z', serie: 'O Segredo da Duquesa', volume: 1 },
    a6: { titulo: 'Capítulos Infinitos', autor: 'Kim', genero: 'Mangá/Manhwa', status: 'lendo', paginas: 150, paginasLidas: 20, tipoProgresso: 'capitulos', criadoEm: dias(3)+'T10:00:00Z' },
  },
  estante_frases: { f1: { texto: 'Nem todo tesouro é prata e ouro.', livro: 'Crônicas de Gelo', autor: 'Marina Alves', criadoEm: dias(2)+'T10:00:00Z' } },
  estante_config: { meta: { ano: hoje.getFullYear(), meta: 12 } },
};
(async () => {
  const browser = await chromium.launch();
  const res = []; const ok = (n, c, extra='') => { res.push([c ? 'PASS' : 'FAIL', n, extra]); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
  await page.goto(BASE); await page.waitForSelector('.hero');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: OUT + '01-inicio-desktop.png' });
  ok('Início carrega com livro em andamento', (await page.textContent('h1')).includes('Vilã'));

  // navegação
  for (const [nome, sel] of [['Estante','Minha estante'],['Frases','Frases'],['Estatísticas','Estatísticas']]) {
    await page.locator('.nav').getByRole('button', { name: nome }).click();
    await page.waitForTimeout(900);
    ok('Aba ' + nome, (await page.textContent('main h1')).includes(sel));
    await page.screenshot({ path: OUT + `02-${nome}.png`, fullPage: true });
  }

  // Estante: visões
  await page.locator('.nav').getByRole('button', { name: 'Estante' }).click(); await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Capas' }).click(); await page.waitForTimeout(500);
  ok('Grade mostra 6 capas', (await page.locator('.grid-capas .capa-item').count()) === 6);
  await page.getByRole('button', { name: 'Lombadas' }).click(); await page.waitForTimeout(900);
  ok('Lombadas mostram 6', (await page.locator('.spine').count()) === 6);
  await page.screenshot({ path: OUT + '03-lombadas.png' });
  await page.getByRole('button', { name: 'Lista' }).click(); await page.waitForTimeout(700);
  ok('Lista mostra 6', (await page.locator('.lista-item').count()) === 6);
  await page.getByRole('button', { name: 'Capas' }).click();

  // busca sem acento
  await page.getByLabel('Buscar').fill('cronicas'); await page.waitForTimeout(400);
  ok('Busca sem acento "cronicas"', (await page.locator('.grid-capas .capa-item').count()) === 1);
  await page.getByLabel('Buscar').fill('zzzz'); await page.waitForTimeout(300);
  ok('Estado vazio da busca', await page.getByText('Nada por aqui').isVisible());
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  // filtros
  await page.getByRole('button', { name: /^Lidos/ }).click(); await page.waitForTimeout(400);
  ok('Filtro Lidos = 2', (await page.locator('.grid-capas .capa-item').count()) === 2);
  await page.getByRole('button', { name: /^Lendo/ }).click(); await page.waitForTimeout(400);
  ok('Filtro Lendo = 2', (await page.locator('.grid-capas .capa-item').count()) === 2);
  await page.getByRole('button', { name: /^Favoritos/ }).click(); await page.waitForTimeout(400);
  ok('Filtro Favoritos = 1', (await page.locator('.grid-capas .capa-item').count()) === 1);
  await page.getByRole('button', { name: /^Tudo/ }).click();
  await page.getByText('Gêneros, séries, tags e coleções').click();
  await page.getByRole('button', { name: /^Fantasia/ }).click(); await page.waitForTimeout(400);
  ok('Filtro gênero Fantasia = 1', (await page.locator('.grid-capas .capa-item').count()) === 1);
  await page.getByRole('button', { name: /Remover filtro Gênero/ }).click();
  await page.getByRole('button', { name: /^indicação/ }).click().catch(()=>{});
  await page.waitForTimeout(300);
  ok('Filtro por tag', (await page.locator('.grid-capas .capa-item').count()) === 1);
  await page.getByRole('button', { name: /Remover filtro Tag/ }).click();

  // detalhe + status + concluir + nota
  await page.locator('.capa-item', { hasText: 'Hábitos' }).click(); await page.waitForTimeout(700);
  await page.screenshot({ path: OUT + '04-detalhe.png' });
  ok('Detalhe abre', await page.locator('.sheet').isVisible());
  await page.locator('.seg').getByRole('button', { name: 'Lendo' }).click(); await page.waitForTimeout(500);
  ok('Mudou para Lendo (progresso aparece)', await page.getByLabel('Quanto já li').isVisible());
  await page.getByLabel('Quanto já li').fill('50'); await page.getByLabel('Quanto já li').blur(); await page.waitForTimeout(500);
  const db1 = await page.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-db')));
  const hab = Object.values(db1.estante_livros).find(l => l.titulo === 'Hábitos Atômicos');
  ok('Progresso salvo + registro de hoje', hab.paginasLidas === 50 && hab.registros?.[0]?.paginas === 50, JSON.stringify(hab.registros));
  await page.locator('.seg').getByRole('button', { name: 'Lido' }).click(); await page.waitForTimeout(600);
  ok('Celebração (toast) ao concluir', await page.locator('.toast').isVisible());
  await page.screenshot({ path: OUT + '05-concluido.png' });
  await page.getByRole('button', { name: 'Nota 8' }).click(); await page.waitForTimeout(400);
  const db2 = await page.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-db')));
  const hab2 = Object.values(db2.estante_livros).find(l => l.titulo === 'Hábitos Atômicos');
  ok('Concluir define dataFim, completa páginas e salva nota', hab2.status==='lido' && !!hab2.dataFim && hab2.paginasLidas===300 && hab2.nota===8);
  await page.getByRole('button', { name: 'Favoritar' }).click(); await page.waitForTimeout(300);
  ok('Favoritar', await page.locator('.sheet').getByRole('button', { name: 'Favorito', exact: true }).isVisible());
  // editar
  await page.getByRole('button', { name: 'Editar' }).click(); await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + '06-form.png' });
  await page.getByLabel(/Tags/).fill('indicação, foco'); await page.getByLabel(/^Autor/).fill('J. Clear');
  await page.getByRole('button', { name: 'Salvar alterações' }).click(); await page.waitForTimeout(600);
  const db3 = await page.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-db')));
  const hab3 = Object.values(db3.estante_livros).find(l => l.titulo === 'Hábitos Atômicos');
  ok('Editar salva autor e tags', hab3.autor==='J. Clear' && hab3.tags.join()==='indicação,foco' && hab3.nota===8);
  // Escape fecha
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  ok('Esc fecha o detalhe', !(await page.locator('.sheet').isVisible().catch(()=>false)));

  // criar livro
  await page.getByRole('button', { name: /Novo título/ }).first().click(); await page.waitForTimeout(400);
  ok('Salvar desabilitado sem título', await page.getByRole('button', { name: 'Salvar na estante' }).isDisabled());
  await page.getByLabel(/^Título/).fill('Livro de Teste'); await page.getByLabel(/^Gênero/).fill('Aventura');
  await page.getByRole('button', { name: 'Salvar na estante' }).click(); await page.waitForTimeout(700);
  ok('Livro novo aparece', (await page.locator('.grid-capas .capa-item').count()) === 7);
  // remover
  page.once('dialog', d => d.accept());
  await page.locator('.capa-item', { hasText: 'Livro de Teste' }).click(); await page.waitForTimeout(500);
  await page.getByRole('button', { name: /Remover da estante/ }).click(); await page.waitForTimeout(600);
  ok('Remover livro', (await page.locator('.grid-capas .capa-item').count()) === 6);

  // frases
  await page.locator('.nav').getByRole('button', { name: 'Frases' }).click(); await page.waitForTimeout(500);
  await page.getByRole('button', { name: /Nova marcação/ }).click(); await page.waitForTimeout(300);
  await page.getByLabel(/^Frase/).fill('Uma frase de teste.'); await page.getByLabel(/^Livro/).fill('Crônicas de Gelo');
  await page.getByRole('button', { name: 'Salvar frase' }).click(); await page.waitForTimeout(600);
  ok('Frase criada', (await page.locator('.quote-card').count()) === 2);
  page.once('dialog', d => d.accept());
  await page.locator('.quote-card').first().getByLabel('Remover frase').click(); await page.waitForTimeout(500);
  ok('Frase removida', (await page.locator('.quote-card').count()) === 1);

  // meta
  await page.locator('.nav').getByRole('button', { name: 'Estatísticas' }).click(); await page.waitForTimeout(900);
  await page.getByLabel('Aumentar meta').click(); await page.waitForTimeout(500);
  ok('Meta editável (+1 = 13)', await page.getByText('13 livros', { exact: true }).isVisible());
  await page.screenshot({ path: OUT + '07-stats-full.png', fullPage: true });

  // persistência
  await page.reload(); await page.waitForSelector('.hero'); await page.waitForTimeout(500);
  await page.locator('.nav').getByRole('button', { name: 'Estatísticas' }).click(); await page.waitForTimeout(600);
  ok('Dados persistem após recarregar (meta=13)', await page.getByText('13 livros', { exact: true }).isVisible());

  // tema escuro
  await page.getByLabel('Ativar modo escuro').click(); await page.waitForTimeout(600);
  await page.locator('.nav').getByRole('button', { name: 'Início' }).click(); await page.waitForTimeout(1200);
  await page.screenshot({ path: OUT + '08-inicio-dark.png' });
  await page.reload(); await page.waitForSelector('.hero');
  ok('Tema escuro persiste', await page.evaluate(() => document.documentElement.classList.contains('dark')));

  // mobile
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mp = await m.newPage(); mp.on('console', x => { if (x.type()==='error') errors.push('mobile: '+x.text()); });
  await mp.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
  await mp.goto(BASE); await mp.waitForSelector('.hero'); await mp.waitForTimeout(1200);
  await mp.screenshot({ path: OUT + '09-mobile-inicio.png' });
  await mp.locator('.tabbar').getByRole('button', { name: 'Estante' }).click(); await mp.waitForTimeout(800);
  await mp.screenshot({ path: OUT + '10-mobile-estante.png' });
  await mp.getByRole('button', { name: 'Lombadas' }).click(); await mp.waitForTimeout(900);
  await mp.screenshot({ path: OUT + '11-mobile-lombadas.png' });
  await mp.locator('.spine').first().click(); await mp.waitForTimeout(700);
  await mp.screenshot({ path: OUT + '12-mobile-detalhe.png' });
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  ok('Mobile sem rolagem horizontal', !overflow);

  // movimento reduzido
  const rc = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1000, height: 800 } });
  const rp = await rc.newPage(); await rp.addInitScript(s => localStorage.setItem('estante-mock-db', JSON.stringify(s)), seed);
  await rp.goto(BASE); await rp.waitForSelector('.hero');
  const dur = await rp.evaluate(() => getComputedStyle(document.querySelector('.reveal')).animationDuration);
  ok('Movimento reduzido neutraliza animações', parseFloat(dur) < 0.01, dur);

  const relevantes = errors.filter(e => !/invalid\.example|ERR_NAME|Failed to load resource/i.test(e));
  ok('Sem erros de console', relevantes.length === 0, relevantes.join(' | '));
  await browser.close();
  res.forEach(r => console.log(r.join(' · ')));
  console.log(res.filter(r => r[0]==='FAIL').length + ' falhas de ' + res.length);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
