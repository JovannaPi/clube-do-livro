# Minha Estante

Biblioteca pessoal de leituras (Next.js + Firebase/Firestore + Tailwind base, estilos próprios em CSS).

## Telas
- **Início** – livro em andamento com progresso e previsão de término, meta do ano, fila de leitura, concluídos recentes e uma frase sorteada.
- **Estante** – capas, **lombadas em prateleira** ou lista; busca sem acento; filtros por status, gênero, série e tag; ordenação.
- **Coleções** – listas próprias (ex.: “Harry Potter”, “Para presentear”): crie, renomeie, exclua e marque livros; filtro por coleção na Estante.
- **Frases** – caderno de citações com filtro por livro.
- **Estatísticas** – meta anual (editável), livros por mês, gêneros, autores, distribuição de notas e calendário de leitura.
- **Buscar livro e capa sozinho** – no formulário de novo livro, digite o título e escolha o resultado (Open Library, gratuito e sem chave): preenche capa, autor, páginas, gênero e sinopse. Se a busca falhar, o cadastro manual continua disponível.
- **Desafios e lembretes** – desafio de livros por mês, sequência de dias lendo e lembretes na tela Início (sequência em risco, livro parado há 14+ dias, desafio do mês atrasado). Os lembretes ficam no app; não há notificações push.
- Detalhe do livro (painel lateral / folha no celular): status, progresso, nota 1–10, resenha, frases do livro, edição e remoção.

## Dados (Firestore)
Coleções já existentes, sem migração: `estante_livros`, `estante_frases`, `estante_config/meta`.
Campos novos e opcionais em `estante_livros`: `tags: string[]`, `colecoes: string[]` (ids de `estante_colecoes`) e `registros: {data, paginas}[]` (histórico diário de leitura; alimenta calendário, sequência e previsão de término). Nova coleção `estante_colecoes` (`nome`, `descricao`, `criadoEm`) e campo opcional `metaMensal` em `estante_config/meta`. Livros antigos continuam funcionando.

As datas usam o **fuso local** do navegador.

## Rodar
```bash
npm install
npm run dev
```

## Testar sem tocar nos dados reais
`ESTANTE_MOCK=1` troca o Firestore por uma versão em memória (salva no `localStorage`).
```bash
ESTANTE_MOCK=1 npm run build && ESTANTE_MOCK=1 npx next start -p 3111
node tests/e2e.cjs         # fluxos principais
node tests/e2e-novas.cjs   # busca de livros, coleções, desafios/lembretes e fuso
# (requerem o pacote `playwright`; a busca usa respostas simuladas)
```

## Estrutura
```
app/            layout (fontes), page (estado, navegação), globals.css (tokens e animações)
components/     Inicio, Estante, Frases, Estatisticas, LivroDetalhe, LivroForm, Capa, ...
lib/            types, store (todas as escritas no Firestore), utils, hooks, theme
tests/          Firestore falso e teste e2e
```


## Identidade visual: diário aconchegante

Papel pontilhado, fitas washi, post-its, carimbos de "LIDO" e capas de tecido geradas (padrão e cor por gênero/título, com etiqueta escrita à mão). Fontes: Caveat (manuscrito), Nunito e Lora. O modo escuro é o "caderno à luz de abajur". Animações respeitam `prefers-reduced-motion`.

## App instalável e modo leitura

- **Instalar:** no Chrome/Android aparece o botão "Instalar app" no rodapé; no iPhone, Compartilhar > Adicionar à Tela de Início. O app abre sem internet (service worker + cache local do Firestore, que sincroniza ao voltar a conexão).
- **Modo leitura:** botão "Ler agora" na tela inicial e no livro em leitura. Página atual com +/−, atalhos (+5, +10, +20, +50), salvamento automático, cronômetro que mantém a tela acesa e sobrevive a recarregar, resumo da sessão (minutos e páginas por hora) e anotação rápida de frases.
