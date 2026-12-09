# AIVEL Backend

API principal em Node.js e Express.

## Windows

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run dev
```

Configure `DATABASE_URL` e `JWT_SECRET` no arquivo `.env`.

## Banco PostgreSQL

Em um banco novo, aplique as migrações em ordem numérica:

```powershell
psql "$env:DATABASE_URL" -f migrations/001_create_usuarios.sql
psql "$env:DATABASE_URL" -f migrations/002_create_documents_quizzes.sql
psql "$env:DATABASE_URL" -f migrations/003_create_library_community.sql
psql "$env:DATABASE_URL" -f migrations/004_create_attempts_results.sql
psql "$env:DATABASE_URL" -f migrations/005_add_alternative_e.sql
psql "$env:DATABASE_URL" -f migrations/006_create_teacher_challenges.sql
psql "$env:DATABASE_URL" -f migrations/007_create_teacher_classes.sql
```

Em bancos existentes que já executaram as migrações 001 a 004, aplique 005,
006 e 007, nesta ordem:

```powershell
psql "$env:DATABASE_URL" -f migrations/005_add_alternative_e.sql
psql "$env:DATABASE_URL" -f migrations/006_create_teacher_challenges.sql
psql "$env:DATABASE_URL" -f migrations/007_create_teacher_classes.sql
```

Se as migrações 005 e 006 já foram aplicadas, basta executar a 007.

A migração 006 mantém contas atuais como estudantes. Contas de professor recebem
um código permanente e único no cadastro; o banco impede sua substituição.
A migração 007 cria turmas, convites por link e códigos públicos de estudante.
Desafios podem ser atribuídos a uma turma; a lista de participantes é registrada
no momento da criação do desafio.

## Usuário inicial de teste

Após executar as migrações, crie o primeiro usuário com credenciais definidas
no ambiente. O script é idempotente e não troca a senha de uma conta existente:

```powershell
$env:INITIAL_USER_NAME = "Teste"
$env:INITIAL_USER_EMAIL = "teste@teste.com"
$env:INITIAL_USER_PASSWORD = "senha123"
npm run seed:initial-user
```

Esse acesso é apenas para desenvolvimento e demonstração. Use uma senha forte
e remova/substitua a conta antes de disponibilizar o sistema publicamente.

## Endpoints

- `GET /health`
- `POST /auth/register`
- `POST /auth/login`
- `GET /profile/me`
- `PUT /profile/me`
- `GET /classes`
- `POST /classes`
- `POST /classes/:id/students` (adiciona pelo código público do estudante)
- `POST /classes/join/:token` (aceita convite)
- `GET /classes/:id`
- `DELETE /classes/:id/students/:studentId`
- `DELETE /classes/:id`

Ao criar um desafio, envie `turma_id` para atribuí-lo a todos os estudantes da
turma ou `estudante_ids` para escolher participantes individualmente; use apenas
uma das duas opções.

Exemplo de cadastro:

```json
{
  "nome": "Estudante",
  "email": "estudante@exemplo.com",
  "senha": "Aivel123"
}
```

As rotas de perfil exigem `Authorization: Bearer <token>`.
