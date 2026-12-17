# Minha Estante

Biblioteca pessoal de leituras (Next.js + Firebase/Firestore + Tailwind base, estilos próprios em CSS).

## Telas
- **Início** – livro em andamento com progresso e previsão de término, meta do ano, fila de leitura, concluídos recentes e uma frase sorteada.
- **Estante** – capas, **lombadas em prateleira** ou lista; busca sem acento; filtros por status, gênero, série e tag; ordenação.
- **Frases** – caderno de citações com filtro por livro.
- **Estatísticas** – meta anual (editável), livros por mês, gêneros, autores, distribuição de notas e calendário de leitura.
- Detalhe do livro (painel lateral / folha no celular): status, progresso, nota 1–10, resenha, frases do livro, edição e remoção.

## Dados (Firestore)
Coleções já existentes, sem migração: `estante_livros`, `estante_frases`, `estante_config/meta`.
Campos novos e opcionais em `estante_livros`: `tags: string[]` e `registros: {data, paginas}[]` (histórico diário de leitura; alimenta o calendário e a previsão de término). Livros antigos continuam funcionando.

## Rodar
```bash
npm install
npm run dev
```

## Testar sem tocar nos dados reais
`ESTANTE_MOCK=1` troca o Firestore por uma versão em memória (salva no `localStorage`).
```bash
ESTANTE_MOCK=1 npm run build && ESTANTE_MOCK=1 npx next start -p 3111
node tests/e2e.cjs      # requer o pacote `playwright` instalado
```

## Estrutura
```
app/            layout (fontes), page (estado, navegação), globals.css (tokens e animações)
components/     Inicio, Estante, Frases, Estatisticas, LivroDetalhe, LivroForm, Capa, ...
lib/            types, store (todas as escritas no Firestore), utils, hooks, theme
tests/          Firestore falso e teste e2e
```
