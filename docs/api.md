# API

A documentação dos endpoints será adicionada durante a implementação do
backend. Os primeiros grupos previstos são:

- autenticação e perfil
- documentos e geração
- quizzes
- comunidade
- tentativas e resultados
- estatísticas e sessões

## Etapa 2 - Backend e autenticação

### `GET /health`

Verifica se o serviço está disponível.

Resposta:

```json
{
  "status": "ok",
  "service": "aivel-backend"
}
```

### `POST /auth/register`

Cria uma conta.

Corpo:

```json
{
  "nome": "Estudante",
  "email": "estudante@exemplo.com",
  "senha": "Aivel123"
}
```

### `POST /auth/login`

Autentica uma conta existente.

Corpo:

```json
{
  "email": "estudante@exemplo.com",
  "senha": "Aivel123"
}
```

### `GET /profile/me`

Retorna o perfil autenticado.

Cabeçalho:

```text
Authorization: Bearer <token>
```

### `PUT /profile/me`

Atualiza o nome do perfil autenticado.

Corpo:

```json
{
  "nome": "Novo nome"
}
```

## Etapa 4 - Geração de quizzes

### `POST /documents/generate`

Requer autenticação JWT e envio multipart.

Parâmetros:

- `quantity`: 50, 75 ou 100
- campo `file`: PDF, DOCX, XLSX ou PPTX

Exemplo PowerShell:

```powershell
curl.exe -X POST "http://localhost:3000/documents/generate?quantity=50" `
  -H "Authorization: Bearer <token>" `
  -F "file=@material.pdf"
```

### `GET /documents/:documentId`

Retorna os metadados do documento pertencente ao usuário.

### `GET /quizzes/:quizId`

Retorna o quiz gerado e suas questões. O gabarito não é exposto nesta etapa;
a estrutura de acesso será preservada para controle posterior.

## Etapa 6 - Biblioteca e comunidade

- `GET /community` pesquisa quizzes públicos. Aceita `busca`, `categoria` e
  `nivel`.
- `GET /community/library` lista os quizzes próprios e salvos do usuário.
- `POST /community/quizzes/:quizId/save` salva um quiz público na biblioteca.
- `DELETE /community/quizzes/:quizId/save` remove o quiz da biblioteca.
- `PUT /community/quizzes/:quizId/publish` publica um quiz próprio após
  `confirmacao_direitos: true`.
- `DELETE /community/quizzes/:quizId/publish` remove o quiz da comunidade.
- `POST /community/quizzes/:quizId/report` cria ou atualiza uma denúncia.

As rotas da biblioteca, salvamento, publicação e denúncia exigem JWT.

## Etapa 7 - Tentativas e resultados

- `POST /attempts/quizzes/:quizId/start` inicia uma tentativa e embaralha a
  ordem das questões.
- `POST /attempts/:attemptId/submit` recebe respostas por IDs e corrige no
  backend.
- `GET /attempts/:attemptId/correction` consulta o gabarito.
- `GET /attempts/:attemptId/pdf` gera o relatório PDF de correção.
- `GET /attempts/stats` retorna quizzes respondidos, pontos, média e tempo.

Todas as rotas exigem JWT. O aplicativo não envia nem recebe o gabarito antes
da finalização.

