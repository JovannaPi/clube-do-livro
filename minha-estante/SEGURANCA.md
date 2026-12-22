# Trancar a estante (passo a passo)

Antes, qualquer pessoa que descobrisse o endereço do banco podia ler e apagar os livros. Agora a estante tem login, e as regras do Firestore deixam entrar só a sua conta.

**Faça nesta ordem.** Se trocar as regras antes de entrar pelo menos uma vez, você fica sem acesso.

## 1. Ligar o login por e-mail (Firebase)
1. Abra o [console do Firebase](https://console.firebase.google.com/) e escolha o projeto **clube-do-livro-39d61**.
2. **Authentication** > **Começar** (se for a primeira vez) > aba **Sign-in method**.
3. Clique em **E-mail/senha**, ligue a primeira chave (**Ativar**) e **Salvar**.

## 2. Criar a sua conta
1. Ainda em **Authentication**, aba **Users** > **Adicionar usuário**.
2. Coloque o seu e-mail e uma senha forte (que você não usa em outro lugar). Anote num gerenciador de senhas.

## 3. Entrar na estante
Publique esta versão do app, abra a estante e entre com o e-mail e a senha do passo 2. As regras ainda estão abertas, então tudo continua funcionando.

## 4. Pegar o seu UID
**Authentication** > **Users**: na linha da sua conta, copie o valor da coluna **User UID**.

## 5. Trocar as regras
1. **Firestore Database** > aba **Regras**.
2. Apague tudo e cole o conteúdo do arquivo `firestore.rules` desta pasta.
3. Troque `COLE_AQUI_O_UID` pelo UID do passo 4 (fica entre aspas).
4. Clique em **Publicar**.

## 6. Conferir
- Numa janela anônima, abra a estante: deve aparecer a tela de entrada, sem nenhum livro.
- Na janela normal, já logada: seus livros aparecem.
- Se algo der errado, na aba **Regras** abra o histórico e volte para a versão anterior.

## Importante
- O app antigo da raiz do repositório (o do clube, em `src/`) usa o mesmo banco e **não tem login**. Com estas regras ele deixa de funcionar. Se você ainda usa, não troque as regras antes de me avisar.
- A senha da conta do calendário (usada para ligar a estante ao clube) continua separada e não muda.
