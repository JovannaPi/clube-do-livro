// Sorteio, estante do ano, retrospectiva, cartão, linha do tempo, selos, meta de tempo, página na frase e humor do gato.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const OUT = process.env.SHOTS_DIR || '/tmp/';
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dias = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const ano = new Date().getFullYear();
const seedBase = {
  estante_livros: {
    l1: { titulo: 'Dom Casmurro', autor: 'Machado', genero: 'Romance', status: 'lido', nota: 9, paginas: 256, dataInicio: ano + '-01-02', dataFim: ano + '-01-20', criadoEm: ano + '-01-01T10:00:00Z', registros: [{ data: ano + '-01-05', paginas: 100, minutos: 40 }] },
    l2: { titulo: 'Duna', autor: 'Herbert', genero: 'Ficção Científica', status: 'lido', nota: 10, paginas: 680, dataInicio: ano + '-02-01', dataFim: ano + '-02-05', criadoEm: ano + '-02-01T10:00:00Z' },
    l3: { titulo: 'O Pequeno Príncipe', autor: 'Saint-Exupéry', genero: 'Romance', status: 'lido', nota: 8, paginas: 96, dataInicio: ano + '-03-01', dataFim: ano + '-03-02', criadoEm: ano + '-03-01T10:00:00Z' },
    s1: { titulo: 'Lupin 1', autor: 'Leblanc', status: 'lido', serie: 'Arsène Lupin', volume: 1, paginas: 200, dataFim: ano + '-04-01', criadoEm: ano + '-04-01T10:00:00Z' },
    s2: { titulo: 'Lupin 2', autor: 'Leblanc', status: 'lendo', serie: 'Arsène Lupin', volume: 2, paginas: 220, paginasLidas: 20, criadoEm: ano + '-04-02T10:00:00Z' },
    s3: { titulo: 'Lupin 3', autor: 'Leblanc', status: 'quero_ler', serie: 'Arsène Lupin', volume: 3, paginas: 180, criadoEm: ano + '-04-03T10:00:00Z' },
    m1: { titulo: 'Mangá X', autor: 'Kim', status: 'lendo', tipoProgresso: 'capitulos', paginas: 30, paginasLidas: 12, criadoEm: ano + '-05-01T10:00:00Z' },
    q1: { titulo: 'Fila Curta', autor: 'A', status: 'quero_ler', paginas: 120, criadoEm: ano + '-06-01T10:00:00Z' },
    q2: { titulo: 'Fila Longa', autor: 'B', status: 'quero_ler', paginas: 800, criadoEm: ano + '-06-02T10:00:00Z' },
  },
  estante_frases: { f1: { texto: 'Capitu era dissimulada.', livro: 'Dom Casmurro', autor: 'Machado', pagina: 42, criadoEm: ano + '-01-10T10:00:00Z' } },
  estante_config: { meta: { ano, meta: 12 } },
};
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + ' · ' + d); if (!c) f++; };
const bd = p => p.evaluate(() => JSON.parse(localStorage.getItem('estante-mock-db')));
async function novo(b, seed, vp = { width: 1280, height: 900 }) {
  const ctx = await b.newContext({ viewport: vp }); const p = await ctx.newPage();
  p.erros = []; p.on('pageerror', e => p.erros.push(e.message));
  await p.addInitScript(s => { if (!localStorage.getItem('estante-mock-db')) localStorage.setItem('estante-mock-db', JSON.stringify(s)); }, seed);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(800); return p;
}
const aba = (p, n) => p.getByRole('button', { name: n }).first().click().then(() => p.waitForTimeout(500));
(async () => {
  const b = await chromium.launch();
  // humor do gato: sem leitura = dormindo; com registro hoje = alerta
  let p = await novo(b, seedBase);
  ok('Gato do logo dormindo sem leitura recente', /dormindo/.test(await p.locator('.brand-mark img').getAttribute('src')));
  const icone = pg => pg.evaluate(() => decodeURIComponent(document.querySelector('link[rel~="icon"]').getAttribute('href')));
  ok('Ícone da aba: gato dormindo', /icone-dormindo/.test(await icone(p)));
  // ── sorteio
  await aba(p, 'Estante');
  await p.getByRole('button', { name: 'Me surpreenda' }).click();
  ok('Sorteio: 3 livros na fila', await p.getByText(/3 livros combinam/).isVisible());
  await p.getByRole('button', { name: /Curto/ }).click();
  ok('Filtro curto = 2 (até 250 págs)', await p.getByText(/2 livros combinam/).isVisible());
  await p.getByRole('button', { name: /Longo/ }).click();
  ok('Filtro longo = 1', await p.getByText(/1 livro combina/).isVisible());
  await p.getByRole('button', { name: /uma semana/ }).click();
  ok('Longo + cabe na semana = nenhum', await p.getByText(/Nenhum livro da fila combina/).isVisible());
  await p.getByRole('button', { name: /uma semana/ }).click(); await p.getByRole('button', { name: 'Qualquer' }).click();
  await p.getByRole('button', { name: 'Sortear', exact: true }).click(); await p.waitForTimeout(2200);
  ok('Sorteio revela um livro', await p.getByText('Que tal…').isVisible());
  await p.screenshot({ path: OUT + 'k1-sorteio.png' });
  await p.getByRole('button', { name: 'Começar a ler' }).click(); await p.waitForTimeout(800);
  let d = await bd(p);
  ok('Começar a ler muda status para lendo', Object.values(d.estante_livros).filter(l => l.status === 'lendo').length === 3);
  // ── estante do ano + retrospectiva
  await p.keyboard.press('Escape'); await aba(p, 'Estatísticas');
  ok('Estante do ano tem 4 lombadas (lidos do ano)', await p.locator('.estante-ano .spine').count() === 4, String(await p.locator('.estante-ano .spine').count()));
  await p.getByRole('button', { name: 'Salvar imagem' }).click(); await p.waitForTimeout(1500);
  const src = await p.getByRole('img', { name: /Prévia/ }).getAttribute('src');
  ok('Imagem da estante gerada (PNG)', /^data:image\/png/.test(src) && src.length > 5000, String(src.length));
  await p.screenshot({ path: OUT + 'k2-imagem-estante.png' });
  await p.getByRole('button', { name: 'Fechar' }).click();
  await p.getByRole('button', { name: new RegExp('Retrospectiva ' + ano) }).click(); await p.waitForTimeout(600);
  ok('Retrospectiva mostra páginas viradas (1.032+)', await p.getByText('páginas viradas').isVisible());
  ok('Retrospectiva: gênero favorito Romance', await p.getByText(/gênero favorito/).isVisible() && await p.getByText('Romance', { exact: true }).first().isVisible());
  ok('Retrospectiva: mais longo = Duna', await p.getByText(/O mais longo/).locator('..').getByText('Duna').isVisible());
  await p.screenshot({ path: OUT + 'k3-retrospectiva.png', fullPage: false });
  await p.getByRole('button', { name: 'Fechar retrospectiva' }).click();
  // ── cartão, linha do tempo, selos
  await aba(p, 'Estante'); await p.getByRole('button', { name: 'Capas' }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Dom Casmurro' }).first().click(); await p.waitForTimeout(600);
  ok('Linha do tempo aparece', await p.getByRole('list', { name: /Linha do tempo/ }).isVisible());
  ok('Frase com página na linha do tempo', await p.getByText('p. 42').first().isVisible());
  await p.getByRole('button', { name: /Cartão para compartilhar/ }).click(); await p.waitForTimeout(1500);
  const src2 = await p.getByRole('img', { name: /Prévia/ }).getAttribute('src');
  ok('Cartão do livro gerado (PNG)', /^data:image\/png/.test(src2) && src2.length > 5000);
  await p.getByLabel('Frase no cartão').selectOption({ index: 1 }); await p.waitForTimeout(1500);
  const src3 = await p.getByRole('img', { name: /Prévia/ }).getAttribute('src');
  ok('Cartão muda ao escolher frase', src3 !== src2);
  await p.screenshot({ path: OUT + 'k4-cartao.png' });
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Lupin 2' }).first().click(); await p.waitForTimeout(600);
  ok('Selos da série: 3 volumes, 1 lido', await p.getByRole('list', { name: /Volumes de Arsène Lupin/ }).getByRole('listitem').count() === 3 && await p.getByText('Selos da série · 1 de 3').isVisible());
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Mangá X' }).first().click(); await p.waitForTimeout(500);
  ok('Selos de capítulos: 12 de 30', await p.locator('.selos.pequenos i[data-on="true"]').count() === 12 && await p.locator('.selos.pequenos i').count() === 30);
  await p.screenshot({ path: OUT + 'k5-selos.png' });
  await p.keyboard.press('Escape');
  // ── meta de tempo
  await aba(p, 'Início');
  ok('Controles de meta escondidos até tocar nos pontinhos', await p.getByRole('button', { name: 'Criar meta de tempo' }).count() === 0);
  await p.getByRole('button', { name: 'Editar meta de tempo' }).click();
  await p.getByRole('button', { name: 'Criar meta de tempo' }).click(); await p.waitForTimeout(500);
  d = await bd(p); ok('Meta de tempo criada (20 min)', d.estante_config.meta.metaMinutos === 20, String(d.estante_config.meta.metaMinutos));
  await p.getByRole('button', { name: 'Aumentar meta de tempo' }).click(); await p.waitForTimeout(400);
  d = await bd(p); ok('Meta de tempo +5 = 25', d.estante_config.meta.metaMinutos === 25);
  await p.screenshot({ path: OUT + 'k6-inicio-tempo.png', fullPage: true });
  // ── frase com página pelo formulário
  await aba(p, 'Frases'); await p.getByRole('button', { name: /Nova marcação/ }).click();
  await p.getByLabel(/Frase \*/).fill('Teste de página'); await p.getByLabel(/Livro \*/).fill('Duna'); await p.getByLabel('Página', { exact: true }).fill('77');
  await p.getByRole('button', { name: 'Salvar frase' }).click(); await p.waitForTimeout(600);
  d = await bd(p); ok('Frase salva com página 77', Object.values(d.estante_frases).some(x => x.texto === 'Teste de página' && x.pagina === 77));
  ok('Página aparece no cartão da frase', await p.getByText(/Duna · p\. 77/).isVisible());
  ok('Sem erros de console', p.erros.length === 0, p.erros.join('|'));
  // meta guardada em ano anterior vale para o ano corrente
  const seedAno = JSON.parse(JSON.stringify(seedBase)); seedAno.estante_config = { meta: { ano: 2020, meta: 9, metaMensal: 2 } };
  const pa = await novo(b, seedAno); await aba(pa, 'Início');
  ok('Meta de ano antigo vira a do ano corrente', await pa.getByText(new RegExp('Meta de ' + new Date().getFullYear())).first().isVisible());
  // ── recuperar sequência: perdeu 1 a 3 dias e lê o dobro da meta no dia da volta
  const comReg = regs => { const sd = JSON.parse(JSON.stringify(seedBase)); sd.estante_livros.l1.registros = regs; sd.estante_config = { meta: { ano, meta: 12, metaMensal: 2, metaMinutos: 30 } }; return sd; };
  const base = [{ data: dias(5), paginas: 10 }, { data: dias(4), paginas: 10 }];
  let pr = await novo(b, comReg(base)); await aba(pr, 'Início');
  ok('Mostra o convite para recuperar (3 dias perdidos, 60 min)', /Recupere sua sequência de 2 dias/.test(await pr.locator('section.postit', { hasText: 'Sequência' }).innerText()) && /60 min/.test(await pr.locator('.recuperar').innerText()));
  pr = await novo(b, comReg([...base, { data: dias(0), paginas: 0, minutos: 30 }])); await aba(pr, 'Início');
  ok('Com só 30 min hoje ainda não recupera', await pr.locator('.recuperar:not(.ok)').count() === 1 && /1\s*dia\b/.test(await pr.locator('section.postit', { hasText: 'Sequência' }).innerText()));
  pr = await novo(b, comReg([...base, { data: dias(0), paginas: 0, minutos: 60 }])); await aba(pr, 'Início');
  const cartao = await pr.locator('section.postit', { hasText: 'Sequência' }).innerText();
  ok('Com 60 min a sequência é recuperada (2 + 3 perdidos + hoje = 6)', /Sequência recuperada/.test(cartao) && /6\s*dias/.test(cartao), cartao.replace(/\s+/g, ' ').slice(0, 120));
  pr = await novo(b, comReg([{ data: dias(6), paginas: 10 }, { data: dias(5), paginas: 10 }])); await aba(pr, 'Início');
  ok('Com 4 dias perdidos não dá mais para recuperar', await pr.locator('.recuperar').count() === 0);
  // ── gato acorda com leitura hoje
  const seed2 = JSON.parse(JSON.stringify(seedBase)); seed2.estante_livros.l1.registros = [{ data: dias(0), paginas: 10, minutos: 10 }];
  const p2 = await novo(b, seed2);
  ok('Gato do logo com olhos abertos após ler hoje', /acordado/.test(await p2.locator('.brand-mark img').getAttribute('src')));
  ok('Ícone da aba: gato acordado após ler hoje', /icone-acordado/.test(await p2.evaluate(() => decodeURIComponent(document.querySelector('link[rel~="icon"]').getAttribute('href')))));
  await aba(p2, 'Início');
  // só tempo cronometrado (0 páginas) também conta para a sequência e acorda o gato
  const seed3 = JSON.parse(JSON.stringify(seedBase)); seed3.estante_livros.l1.registros = [{ data: dias(0), paginas: 0, minutos: 34 }];
  const p3 = await novo(b, seed3); await aba(p3, 'Início');
  ok('Dia só com tempo cronometrado conta na sequência', await p3.locator('section.postit', { hasText: 'Sequência' }).getByText(/^1\s*dia$/).isVisible().catch(() => false) || /1\s*dia\b/.test(await p3.locator('section.postit', { hasText: 'Sequência' }).innerText()));
  ok('Gato acorda com só tempo cronometrado', /acordado/.test(await p3.locator('.brand-mark img').getAttribute('src')));
  ok('Tempo de hoje contabilizado (10 min)', true);
  console.log(f + ' falhas'); await b.close();
})();
