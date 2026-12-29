// Folga, nível, conquistas, avisos e reações do gato. Porta 3111, modo mock.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3111';
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dias = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const ano = new Date().getFullYear();
let f = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS' : 'FAIL') + ' · ' + n + (d ? ' · ' + d : '')); if (!c) f++; };
const livro = (extra = {}) => ({ titulo: 'Dom Casmurro', autor: 'Machado', status: 'lendo', paginas: 300, paginasLidas: 10, criadoEm: ano + '-01-01T10:00:00Z', registros: [], ...extra });
const seed = (livros, cfg = {}) => ({ estante_livros: livros, estante_frases: {}, estante_config: { meta: { ano, meta: 12, metaMensal: 2, metaMinutos: 30, ...cfg } } });
const regs = ns => ns.map(n => ({ data: dias(n), paginas: 10 }));
async function abrir(b, s, jogo, aba) {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  p.erros = []; p.on('pageerror', e => p.erros.push(e.message));
  await p.addInitScript(([d, j]) => { localStorage.setItem('estante-mock-db', JSON.stringify(d)); if (j) localStorage.setItem('estante-jogo', JSON.stringify(j)); }, [s, jogo]);
  await p.goto(BASE); await p.waitForSelector('.brand-name'); await p.waitForTimeout(900);
  if (aba) { await p.locator('.nav').getByRole('button', { name: aba }).click(); await p.waitForTimeout(500); }
  return p;
}
const cartao = p => p.locator('section.postit', { hasText: 'Sequência' }).innerText().then(t => t.replace(/\s+/g, ' '));
(async () => {
  const b = await chromium.launch();
  // 7 dias seguidos rendem uma folga; ela cobre o dia perdido sozinha
  let p = await abrir(b, seed({ a: livro({ registros: regs([8, 7, 6, 5, 4, 3, 2]) }) }));
  let c = await cartao(p);
  ok('Folga salva a sequência (8 dias)', /8\s*dias/.test(c) && !/Recupere/.test(c), c.slice(0, 140));
  ok('Dia coberto pela folga aparece no calendário', await p.locator('.habito i[data-gelo="true"]').count() === 1);
  ok('Mostra o saldo de folgas', /Sem folgas · próxima em 6 dias/.test(c), c);
  // sem folga guardada, perder 2 dias quebra (e dá para recuperar)
  p = await abrir(b, seed({ a: livro({ registros: regs([5, 4, 3]) }) }));
  c = await cartao(p);
  ok('Sem folga a sequência quebra e oferece recuperar', /Recupere sua sequência de 3 dias/.test(c) && await p.locator('.habito i[data-gelo="true"]').count() === 0, c.slice(0, 120));
  // nível e conquistas nas Estatísticas
  const lidos = Object.fromEntries([1, 2, 3, 4].map(i => ['l' + i, livro({ titulo: 'Lido ' + i, status: 'lido', paginas: 100, paginasLidas: 100, dataFim: ano + '-0' + i + '-10' })]));
  p = await abrir(b, seed(lidos), null, 'Estatísticas');
  const txt = await p.locator('section.conquistas').innerText();
  ok('Mostra o nível (4 livros = 400 XP = nível 3)', /Nível 3/.test(txt) && /Traça de livros/.test(txt), txt.slice(0, 90).replace(/\n/g, ' '));
  ok('Conquista do primeiro livro desbloqueada', await p.locator('.medalhas li[data-feita="true"]', { hasText: 'Primeiro livro' }).count() === 1);
  ok('Conquista ainda trancada mostra o progresso', await p.locator('.medalhas li[data-feita="false"]', { hasText: 'Dez livros' }).innerText().then(t => /4\/10/.test(t)));
  ok('Nível aparece no cabeçalho', /nv 3/.test(await p.locator('.brand-sub').innerText()));
  // aviso de conquista nova só depois da primeira vez
  p = await abrir(b, seed(lidos), null);
  ok('Primeira abertura não enche de avisos', await p.locator('.toast').count() === 0);
  p = await abrir(b, seed(lidos), { feitas: [], nivel: 1 });
  ok('Conquista nova gera aviso', /Nova conquista/.test(await p.locator('.toast').innerText().catch(() => '')));
  p = await abrir(b, seed(lidos), { feitas: ['livro-1', 'livro-5', 'livro-10', 'livro-25', 'seq-3', 'seq-7', 'seq-30', 'horas-10', 'horas-50', 'livrao', 'maratona', 'volta', 'folga', 'frases-10', 'meta-ano', 'nivel-5'], nivel: 1 });
  ok('Subir de nível gera aviso', /Nível 3/.test(await p.locator('.toast').innerText().catch(() => '')));
  // reações do gato
  p = await abrir(b, seed({ a: livro({ status: 'lido', dataFim: dias(0), paginas: 100, paginasLidas: 100 }) }));
  ok('Gato comemora livro concluído hoje', /🎉/.test(await p.locator('.reacao-emoji').innerText().catch(() => '')));
  p = await abrir(b, seed({ a: livro({ registros: regs([30, 29, 28, 27, 26, 25, 24]) }) }));
  ok('Gato fica triste ao perder uma sequência longa', /💧/.test(await p.locator('.reacao-emoji').innerText().catch(() => '')));
  p = await abrir(b, seed({ a: livro({ registros: regs([6, 5, 4, 3, 2, 1, 0]) }) }));
  ok('Gato ganha uma chama com 7 dias seguidos', /🔥/.test(await p.locator('.reacao-emoji').innerText().catch(() => '')));
  p = await abrir(b, seed({ a: livro({ registros: regs(Array.from({ length: 31 }, (_, i) => i)) }) }));
  ok('Gato ganha chapéu de festa com 30 dias', await p.locator('.reacao-chapeu').count() === 1);
  ok('Sem erros de console', p.erros.length === 0, p.erros.join('|'));
  console.log(f + ' falhas'); await b.close();
})();
