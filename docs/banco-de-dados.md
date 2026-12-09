# Banco de dados

O banco inicial será PostgreSQL.

Entidades previstas:

- usuários e perfis
- documentos
- quizzes
- questões
- alternativas
- quizzes salvos
- tentativas
- respostas de usuários
- sessões de estudo
- denúncias

## Migração inicial

A migração `backend/migrations/001_create_usuarios.sql` cria a tabela
`usuarios` com:

- chave primária UUID
- nome
- e-mail único
- hash da senha
- datas de criação e atualização

A senha nunca é armazenada em texto puro. O backend utiliza bcrypt antes de
persistir o valor.

## Migração de geração

A migração `backend/migrations/002_create_documents_quizzes.sql` cria:

- `documentos`
- `quizzes`
- `questoes`
- `alternativas`

Ela estabelece os relacionamentos com o usuário e restringe quantidade,
número de alternativas e dificuldade por meio de constraints.

## Migração da biblioteca e comunidade

A migração `backend/migrations/003_create_library_community.sql` cria:

- `quizzes_salvos`, com associação única entre usuário e quiz.
- `denuncias`, com status de moderação e denúncia única por usuário e quiz.
- Índices para publicação, categoria, nível, biblioteca e moderação.

## Migração de tentativas e resultados

A migração `backend/migrations/004_create_attempts_results.sql` cria:

- `tentativas`, com nota, acertos, erros, ordem usada e duração.
- `respostas_usuario`, com associação única por tentativa e questão.
- `sessoes_estudo`, vinculada ao início de uma tentativa.

