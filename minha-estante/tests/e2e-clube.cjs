// Ligação somente leitura com o clube do livro do calendário (clube falso no teste).
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const hoje = iso(new Date()); const ano = new Date().getFullYear();
const seed = { estante_livros: { a: { titulo: 'Dom Casmurro', autor: 'Machado', status: 'lido', paginas: 200, dataFim: hoje, criadoEm: hoje + 'T10:00:00Z' } },
  estante_frases: {}, estante_config: { meta: { ano, meta: 12, metaMensal: 2 } } };
const clube = { uid: 'eu', capitulos: { A: 5 }, docs: [
  { id: 'A', titulo: 'Orgulho e Preconceito', autor: 'Austen', status: 'lendo', leitorAtualUid: 'eu', totalCapitulos: 20, leituras: { eu: { dataInicio: hoje } } },
  { id: 'B', titulo: 'Rebecca', autor: 'du Maurier', status: 'concluido', totalCapitulos: 30, leituras: { eu: { dataInicio: hoje, dataFim: hoje, nota: 9 }, ela: { nota: 8 } } },
  { id: 'C', titulo: 'Livro Só Planejado', status: 'planejado' },
  { id: 'D', titulo: 'Dom Casmurro', status: 'concluido', leituras: { eu: { dataFim: hoje, nota: 7 } } },
  { id: 'E', titulo: 'Largado no Meio', status: 'abandonado', leituras: { eu: { dataInicio: hoje } } },
  { id: 'F', titulo: 'Leitura da Outra', status: 'lendo', leitorAtualUid: 'ela', leituras: { ela: { dataInicio: hoje } } } ] };
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + (d ? ' · ' + d : '')); if (!c) f++; };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(([s, c]) => { if (!localStorage.getItem('estante-mock-db')) { localStorage.setItem('estante-mock-db', JSON.stringify(s)); localStorage.setItem('estante-mock-clube', JSON.stringify(c)); } }, [seed, clube]);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(800);
  ok('Sem conexão: só o livro da estante', /1 título/.test(await p.locator('.brand-sub').innerText()));
  await p.getByRole('button', { name: 'Conectar ao clube do livro' }).click();
  await p.getByLabel('E-mail do calendário').fill('eu@teste.com'); await p.getByLabel('Senha').fill('errada');
  await p.getByRole('button', { name: 'Conectar', exact: true }).click();
  await p.getByText('E-mail ou senha do calendário não conferem.').waitFor();
  ok('Senha errada mostra o erro e não conecta', await p.getByRole('dialog').isVisible());
  await p.getByLabel('Senha').fill('certa'); await p.getByRole('button', { name: 'Conectar', exact: true }).click();
  await p.getByText(/Clube do livro conectado/).waitFor(); await p.waitForTimeout(400);
  const sub = await p.locator('.brand-sub').innerText();
  ok('Entram 3 do clube (lendo, lido, abandonado) além do da estante', /4 títulos/.test(sub), sub);
  ok('Lidos: Dom Casmurro + Rebecca = 2 (repetido não conta em dobro)', /2 lidos/.test(sub), sub);
  ok('Avisa que 1 já estava na estante', await p.getByText(/1 já estavam na estante/).isVisible());
  await p.getByRole('button', { name: 'Estante', exact: true }).first().click().catch(() => {});
  await p.locator('.tabbar, nav').getByText('Estante', { exact: true }).first().click(); await p.waitForTimeout(500);
  await p.getByRole('button', { name: 'Capas', exact: true }).click(); await p.waitForTimeout(400);
  const corpo = await p.locator('main').innerText();
  ok('Livros do clube aparecem na estante', /Orgulho e Preconceito/.test(corpo) && /Rebecca/.test(corpo) && /Largado no Meio/.test(corpo));
  ok('Planejado e leitura da outra pessoa não entram', !/Livro Só Planejado/.test(corpo) && !/Leitura da Outra/.test(corpo));
  await p.locator('main').getByText('Orgulho e Preconceito').first().click(); await p.waitForSelector('.sheet');
  const sheet = await p.locator('.sheet').innerText();
  ok('Detalhe de livro do clube não mostra mais o aviso azul', !/Do clube do livro\./.test(sheet));
  ok('Progresso do clube: 5 de 20 capítulos', /5 de 20/.test(sheet), sheet.match(/\d+% · [^\n]+/)?.[0]);
  ok('Detalhe sem editar, status e remover (só os extras pessoais)', await p.locator('.sheet .seg').count() === 0 && await p.getByRole('button', { name: /Editar|Remover da estante/ }).count() === 0 && await p.getByRole('button', { name: /Favoritar/ }).count() === 1);
  ok('Sem campo para mexer no progresso', await p.locator('.sheet input[type=range]').count() === 0);
  await p.getByRole('button', { name: /Favoritar/ }).click(); await p.waitForTimeout(400);
  ok('Favoritar o livro do clube funciona', await p.locator('.sheet button[aria-pressed=true]').count() >= 1);
  await p.getByRole('button', { name: /Ler agora/ }).click(); await p.waitForSelector('.leitura');
  ok('Modo leitura do clube: só cronômetro (sem páginas nem "Terminei")', await p.locator('.leitura-pagina').count() === 0 && await p.getByRole('button', { name: /Terminei o livro/ }).count() === 0);
  await p.getByRole('button', { name: /Começar a ler/ }).click();
  await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('estante-cronometro')); c.inicio = Date.now() - 25 * 60000; localStorage.setItem('estante-cronometro', JSON.stringify(c)); });
  await p.reload(); await p.waitForSelector('.brand-name'); await p.waitForTimeout(800);
  await p.locator('main').getByRole('button', { name: /Ler agora/ }).first().click(); await p.waitForSelector('.leitura');
  await p.getByRole('button', { name: /Encerrar sessão/ }).click(); await p.waitForTimeout(500);
  ok('Sessão de ~25 min guardada', /Sessão guardada: 2[45] min/.test(await p.locator('.leitura-aviso').innerText()));
  await p.getByRole('button', { name: 'Sair do modo leitura' }).click(); await p.waitForTimeout(300);
  const bd = await p.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-db')));
  const ex = bd.estante_clube_extras?.A;
  ok('Minutos e favorito ficam em estante_clube_extras', !!ex && ex.favorito === true && ex.registros?.[0]?.minutos >= 24, JSON.stringify(ex));
  ok('Nada do clube foi para estante_livros', Object.keys(bd.estante_livros).length === 1 && !('status' in (ex ?? {})) && !('paginasLidas' in (ex ?? {})));
  await p.locator('main').getByText('Rebecca').first().click(); await p.waitForSelector('.sheet');
  ok('Livro lido mostra a nota do clube', /Sua nota no clube · 9\/10/.test(await p.locator('.sheet').innerText()));
  await p.getByRole('button', { name: 'Fechar' }).click();
  const gravado = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('estante-mock-db')).estante_livros));
  ok('Nada do clube foi gravado nos livros da estante', !/clube:|Orgulho|Rebecca/.test(gravado));
  await p.reload(); await p.waitForSelector('.brand-name'); await p.waitForTimeout(800);
  ok('Continua conectado depois de recarregar', /4 títulos/.test(await p.locator('.brand-sub').innerText()));
  // diário escrito direto no clube
  await p.locator('.tabbar, nav').getByText('Estante', { exact: true }).first().click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Capas', exact: true }).click(); await p.waitForTimeout(400);
  await p.locator('main').getByText('Orgulho e Preconceito').first().click(); await p.waitForSelector('.sheet');
  ok('Diário do clube aparece para livro em leitura', await p.getByLabel('Impressão geral').isVisible());
  ok('Capítulo sugerido é o próximo (6)', await p.getByLabel('Capítulo do diário').inputValue() === '6');
  await p.getByLabel('Impressão geral').fill('Darcy me irritou e me conquistou.');
  await p.getByRole('button', { name: 'Emoção 🤔' }).click();
  await p.getByLabel('Frase favorita').fill('Orgulho demais.');
  await p.getByRole('button', { name: 'Salvar no clube' }).click(); await p.getByText('✓ Salvo no clube').waitFor();
  const dc = await p.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-clube-diario') || '{}'));
  ok('Diário gravado no clube (capítulo 6)', dc['A:6']?.impressao?.includes('Darcy') && dc['A:6'].emocoes[0] === '🤔' && dc['A:6'].frase === 'Orgulho demais.', JSON.stringify(dc));
  await p.waitForTimeout(300);
  ok('Progresso do clube sobe para 6 de 20', /6 de 20/.test(await p.locator('.sheet').innerText()));
  const bd2 = await p.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-db')));
  ok('Diário não vai para os dados da estante', !JSON.stringify(bd2.estante_livros).includes('Darcy') && !JSON.stringify(bd2.estante_clube_extras ?? {}).includes('Darcy'));
  await p.getByRole('button', { name: 'Fechar' }).click();
  await p.locator('.tabbar, nav').getByText(/Estat/).first().click(); await p.waitForTimeout(500);
  const est = await p.locator('main').innerText();
  ok('Estatísticas mostram horas lidas (25 min do clube)', /Horas lidas/.test(est) && /2[45] min/.test(est) && /Orgulho e Preconceito/.test(est));
  p.once('dialog', d => d.accept());
  await p.getByRole('button', { name: 'Desconectar' }).click(); await p.waitForTimeout(500);
  ok('Desconectar tira os livros do clube', /1 título/.test(await p.locator('.brand-sub').innerText()));
  ok('Sem erros de página', erros.length === 0, erros.join('|'));
  await b.close(); console.log(f ? `${f} falha(s)` : 'tudo certo'); process.exit(f ? 1 : 0);
})();
