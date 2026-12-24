// Abandonado (DNF), humor e ritmo, meia nota e releitura.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const OUT = process.env.SHOTS_DIR || '/tmp/';
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const hoje = iso(new Date()); const ano = new Date().getFullYear();
const seed = { estante_livros: {
  a: { titulo: 'Duna', autor: 'H', status: 'lido', nota: 8, paginas: 600, dataInicio: hoje, dataFim: hoje, criadoEm: hoje + 'T10:00:00Z' },
  b: { titulo: 'Fila Curta', autor: 'A', status: 'lendo', paginas: 300, paginasLidas: 120, dataInicio: hoje, criadoEm: hoje + 'T10:00:00Z' } },
  estante_frases: {}, estante_config: { meta: { ano, meta: 12, metaMensal: 2 } } };
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + (d ? ' · ' + d : '')); if (!c) f++; };
const bd = p => p.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-db')).estante_livros);
const livro = async (p, t) => Object.values(await bd(p)).find(l => l.titulo === t);
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(800);
  const desafio = () => p.locator('section.postit[aria-label="Desafio do mês"]').innerText();
  ok('Desafio começa com 1/2', /1\s*\/\s*2/.test(await desafio()));
  await p.getByRole('button', { name: 'Estante' }).first().click(); await p.waitForTimeout(600);
  const abrir = async t => { await p.getByRole('button', { name: t, exact: true }).first().click(); await p.waitForTimeout(500); };
  const fechar = async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(400); };

  // ── abandonado
  await abrir('Fila Curta');
  ok('Quatro opções de status', await p.getByRole('group', { name: 'Status da leitura' }).getByRole('button').count() === 4);
  await p.getByRole('group', { name: 'Status da leitura' }).getByRole('button', { name: 'Abandonado' }).click(); await p.waitForTimeout(500);
  let l = await livro(p, 'Fila Curta');
  ok('Status gravado como abandonado com data', l.status === 'abandonado' && l.abandonadoEm === hoje);
  const campo = p.getByLabel(/Parei na página/);
  ok('Mostra a página em que parou (120)', await campo.inputValue() === '120');
  await campo.fill('150'); await campo.press('Enter'); await p.waitForTimeout(500);
  ok('Página em que parou salva (150)', (await livro(p, 'Fila Curta')).paginasLidas === 150);
  ok('Linha do tempo registra o abandono', await p.getByText('Deixou de lado').count() >= 1);
  await p.screenshot({ path: OUT + 'abandonado.png' });
  await p.getByRole('group', { name: 'Status da leitura' }).getByRole('button', { name: 'Lendo' }).click(); await p.waitForTimeout(500);
  l = await livro(p, 'Fila Curta');
  ok('Voltar a "Lendo" limpa a data de abandono', l.status === 'lendo' && l.abandonadoEm === undefined);
  await p.getByRole('group', { name: 'Status da leitura' }).getByRole('button', { name: 'Abandonado' }).click(); await p.waitForTimeout(400);
  await fechar();
  await p.getByRole('button', { name: /^Abandonados/ }).click(); await p.waitForTimeout(500);
  ok('Filtro "Abandonados" mostra 1 livro', await p.locator('.spine').count() === 1);
  await p.getByRole('button', { name: 'Capas' }).click(); await p.waitForTimeout(500);
  ok('Capa tem o carimbo de abandonado', await p.locator('.carimbo').count() === 1);
  await p.getByRole('button', { name: /^Tudo/ }).click(); await p.waitForTimeout(300);

  // ── meia nota
  await p.getByRole('button', { name: 'Duna' }).first().click(); await p.waitForTimeout(500);
  await p.getByRole('button', { name: 'Meio ponto a mais' }).click(); await p.waitForTimeout(500);
  ok('Nota 8,5 gravada', (await livro(p, 'Duna')).nota === 8.5);
  ok('Nota exibida com vírgula', await p.getByText(/8,5\/10/).first().isVisible());
  await p.getByRole('button', { name: 'Meio ponto a mais' }).click(); await p.waitForTimeout(400);
  ok('Tirar o meio ponto volta a 8', (await livro(p, 'Duna')).nota === 8);
  await p.getByRole('button', { name: 'Nota 10', exact: true }).click(); await p.waitForTimeout(400);
  ok('Nota 10 não aceita meio ponto', await p.getByRole('button', { name: 'Meio ponto a mais' }).isDisabled());
  await p.getByRole('button', { name: 'Nota 8', exact: true }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Meio ponto a mais' }).click(); await p.waitForTimeout(300);

  // ── humor e ritmo
  await p.getByRole('group', { name: 'Clima do livro' }).getByRole('button', { name: 'Tenso' }).click();
  await p.getByRole('group', { name: 'Clima do livro' }).getByRole('button', { name: 'Emocionante' }).click();
  await p.getByRole('group', { name: 'Ritmo da leitura' }).getByRole('button', { name: 'Rápido' }).click(); await p.waitForTimeout(500);
  l = await livro(p, 'Duna');
  ok('Clima e ritmo gravados', JSON.stringify(l.clima) === '["Tenso","Emocionante"]' && l.ritmo === 'rapido', JSON.stringify([l.clima, l.ritmo]));
  await p.getByRole('group', { name: 'Clima do livro' }).getByRole('button', { name: 'Emocionante' }).click(); await p.waitForTimeout(400);
  ok('Desmarcar um clima funciona', JSON.stringify((await livro(p, 'Duna')).clima) === '["Tenso"]');

  // ── releitura
  ok('Começa como lido 1 vez', await p.getByText(/lido 1 vez/).isVisible());
  await p.getByRole('button', { name: 'Li de novo' }).click(); await p.waitForTimeout(500);
  ok('Releitura guardada sem duplicar o livro', (await livro(p, 'Duna')).releituras?.length === 1 && Object.values(await bd(p)).filter(x => x.titulo === 'Duna').length === 1);
  ok('Mostra lido 2 vezes', await p.getByText(/lido 2 vezes/).isVisible());
  ok('Não repete a mesma data', await p.getByRole('button', { name: 'Li de novo' }).isDisabled());
  ok('Linha do tempo mostra "Leu de novo"', await p.getByText('Leu de novo').count() >= 1);
  await p.screenshot({ path: OUT + 'detalhe-novo.png', fullPage: false });
  await fechar();
  await p.getByRole('button', { name: 'Início' }).first().click(); await p.waitForTimeout(600);
  ok('Desafio continua 1/2 (abandonado e releitura não contam)', /1\s*\/\s*2/.test(await desafio()), (await desafio()).replace(/\n/g, ' ').slice(0, 60));

  // ── estatísticas
  await p.getByRole('button', { name: 'Estatísticas' }).first().click(); await p.waitForTimeout(900);
  const reg = p.getByRole('region', { name: 'Humor e ritmo' });
  ok('Humor: "mais livros tenso, em ritmo rápido"', /tenso/i.test(await reg.innerText()) && /rápido/i.test(await reg.innerText()));
  const tela = await p.locator('main, body').first().innerText();
  ok('Estatísticas: 1 abandonado e 1 releitura', /1\s*\nAbandonados/.test(tela) && /1\s*\nReleituras/.test(tela));
  await reg.scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + 'estatisticas-humor.png' });
  ok('Sem erros de página', erros.length === 0, erros.join('|'));
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
