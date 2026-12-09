# API do serviço de IA AIVEL

Este documento descreve os recursos implementados atualmente no serviço Python do AIVEL. Ele também aponta o que ainda falta para transformar o serviço em uma API comercial ou multiaplicação para terceiros.

## Visão geral

O serviço recebe documentos, extrai texto, solicita ao Google Gemini a criação de questões educacionais estruturadas e devolve o resultado em JSON. Também gera PDFs de correção e relatórios de desafios a partir de dados enviados pelo backend.

O serviço não mantém usuários, quizzes ou arquivos em um banco de dados. O backend principal é responsável por autenticar usuários, persistir os quizzes e controlar permissões.

O CORS não libera origens de navegador (`allow_origins` está vazio), e o cabeçalho `x-ai-service-token` não está liberado para preflight CORS. Portanto, o uso previsto é servidor-a-servidor; chamadas diretas de JavaScript no navegador não estão habilitadas.

### Endereço atual

```text
https://aivel-ai-service.onrender.com
```

O endereço acima corresponde ao deploy atual no Render. Os endpoints também estão descritos na documentação interativa do FastAPI:

```text
https://aivel-ai-service.onrender.com/docs
```

## Autenticação atual

As rotas de geração e PDF aceitam o cabeçalho `x-ai-service-token`. Se a variável de ambiente `AI_SERVICE_TOKEN` estiver configurada no serviço, o valor recebido no cabeçalho precisa corresponder a ela; caso contrário, a rota responde `401`.

```http
x-ai-service-token: SEU_TOKEN_COMPARTILHADO
```

Essa autenticação é um segredo compartilhado entre serviços. Ela não cria chaves individuais para cada aplicação, não identifica o consumidor e não oferece cotas por cliente. A configuração do Render deve manter `AI_SERVICE_TOKEN` preenchido. Sem essa variável, a verificação de token é desativada pelo código.

Não coloque esse token em aplicativos mobile, páginas web ou código distribuído ao usuário. Chamadas de aplicações externas devem sair de um backend controlado por quem integra o serviço.

## Endpoints

### `GET /health`

Verifica se o processo está respondendo. Não exige token.

Resposta `200`:

```json
{
  "status": "ok",
  "service": "aivel-ai-service"
}
```

### `POST /generate?quantity={quantidade}`

Recebe um documento como `multipart/form-data`, extrai texto e gera questões de múltipla escolha.

Parâmetros:

| Campo | Obrigatório | Valores/descrição |
| --- | --- | --- |
| `file` | Sim | Arquivo PDF, DOCX, XLSX ou PPTX. |
| `quantity` | Não | `50`, `75` ou `100`. O padrão é `50`. |
| `x-ai-service-token` | Condicional | Obrigatório quando `AI_SERVICE_TOKEN` estiver configurado. |

Exemplo com cURL:

```bash
curl -X POST \
  "https://aivel-ai-service.onrender.com/generate?quantity=50" \
  -H "x-ai-service-token: SEU_TOKEN_COMPARTILHADO" \
  -F "file=@material.pdf"
```

Resposta resumida:

```json
{
  "status": "success",
  "resultado": {
    "titulo_sugerido": "Fundamentos de redes",
    "assunto_principal": "Redes de computadores",
    "questoes": [
      {
        "enunciado": "Qual é a função principal de um roteador?",
        "alternativas": [
          { "id": "A", "texto": "Conectar redes diferentes" },
          { "id": "B", "texto": "Armazenar arquivos" },
          { "id": "C", "texto": "Editar documentos" },
          { "id": "D", "texto": "Imprimir páginas" },
          { "id": "E", "texto": "Exibir vídeos" }
        ],
        "resposta_correta": "A",
        "explicacao": "O roteador encaminha pacotes entre redes.",
        "dificuldade": "facil",
        "referencia_conteudo": "Seção sobre equipamentos de rede"
      }
    ]
  }
}
```

O exemplo mostra uma questão; a resposta real contém exatamente a quantidade solicitada. Cada questão tem cinco alternativas identificadas por `A` a `E`, uma resposta correta, uma explicação, dificuldade (`facil`, `medio` ou `dificil`) e uma referência de conteúdo quando disponível.

### `POST /pdf/correction`

Gera um PDF A4 de correção a partir dos dados JSON enviados pelo chamador. Não consulta banco de dados e não corrige respostas: o chamador deve enviar nota, acertos, erros, resposta escolhida, gabarito e explicação já calculados.

Corpo esperado:

```json
{
  "quiz": {
    "titulo": "Fundamentos de redes"
  },
  "attempt": {
    "nota": 80,
    "total_acertos": 8,
    "total_erros": 2
  },
  "responses": [
    {
      "enunciado": "Qual é a função principal de um roteador?",
      "alternativa_selecionada": "A",
      "texto_selecionado": "Conectar redes diferentes",
      "alternativa_correta": "A",
      "texto_correto": "Conectar redes diferentes",
      "correta": true,
      "explicacao": "O roteador encaminha pacotes entre redes."
    }
  ]
}
```

Retorna bytes PDF com `Content-Type: application/pdf`. A resposta selecionada aparece em verde quando correta e em vermelho quando incorreta; a resposta correta e a explicação também são mostradas.

### `POST /pdf/challenge-report`

Gera um relatório PDF de progresso de um desafio. O chamador fornece os dados dos participantes; o serviço não busca essas informações em banco.

Corpo esperado:

```json
{
  "challenge": {
    "titulo_quiz": "Revisão de biologia",
    "nome_professor": "Professora Ana",
    "total_questoes": 20
  },
  "report_type": "em_andamento",
  "progress_total": 62.5,
  "participants": [
    {
      "nome": "Estudante",
      "status": "em_andamento",
      "questoes_respondidas": 10,
      "total_questoes": 20,
      "progresso": 50,
      "nota": null,
      "respostas": []
    }
  ]
}
```

`report_type` aceita `em_andamento` ou `finalizado`. No relatório finalizado, o serviço também inclui o gabarito enviado em `respostas`. A resposta é um arquivo PDF.

## Arquivos e limites atuais

| Formato | Conteúdo extraído |
| --- | --- |
| PDF | Texto selecionável das páginas. |
| DOCX | Parágrafos e tabelas. |
| XLSX | Valores de células e nomes das planilhas. |
| PPTX | Texto presente em formas dos slides. |

Limites implementados:

- Até 20 MB por arquivo.
- Até 100 páginas para PDF.
- No mínimo 300 caracteres de texto extraído.
- No máximo 150.000 caracteres enviados ao provedor de IA; o texto excedente é truncado.
- Quantidades de quiz limitadas a 50, 75 ou 100 questões.
- A chamada ao Gemini usa timeout de até 120 segundos.

O serviço não implementa OCR para PDFs escaneados, leitura de texto em imagens, tradução configurável, divisão em lotes, processamento assíncrono ou acompanhamento de progresso. Arquivos com pouco texto extraível são recusados.

O endpoint Python seleciona o extrator pela extensão do nome do arquivo. A validação de MIME e assinatura de arquivo feita pelo backend AIVEL não deve ser presumida por clientes que chamem o `ai-service` diretamente; uma API pública deve adicionar validação robusta de tipo/conteúdo, limites de requisição e tratamento de documentos malformados.

## Provedor e qualidade do resultado

Atualmente, `AI_PROVIDER=gemini` é o único provedor implementado. O modelo é escolhido por `GEMINI_MODEL`; o deploy atual define `gemini-2.0-flash`. A chave `GEMINI_API_KEY` fica no ambiente do serviço e não deve ser enviada pelo cliente.

O prompt orienta o modelo a usar apenas o material fornecido, não inventar fatos nem repetir questões. A API valida a estrutura, a quantidade final e os IDs das cinco alternativas. Essa validação não comprova a precisão factual do gabarito nem elimina duplicidades semânticas; resultados gerados por IA devem ser revisados quando a aplicação exigir alta confiabilidade.

O texto extraído do arquivo é enviado ao Google Gemini para geração. Não envie documentos que você não tenha autorização para processar. O serviço não grava os arquivos em armazenamento persistente por conta própria.

## Erros mais comuns

| HTTP | Situação típica |
| --- | --- |
| `401` | Token ausente ou inválido quando `AI_SERVICE_TOKEN` está configurado. |
| `422` | Quantidade inválida, formato não suportado, arquivo vazio/protegido, limite excedido ou texto insuficiente. |
| `502` | Resposta do provedor inválida ou estrutura gerada incompatível. |
| `503` | Provedor indisponível, chave ausente ou geração interrompida/falhou. |

## Uso por outras aplicações

Hoje, outros backends podem chamar os endpoints descritos acima. O serviço não oferece uma API pública multi-tenant pronta para distribuir diretamente a vários clientes: existe apenas um token compartilhado, sem cadastro de aplicações, criação/revogação de chaves, limites por consumidor, cotas, controle de custos ou plano de cobrança.

Para uma oferta pública a terceiros, recomenda-se colocar um gateway ou backend de integração à frente do serviço e implementar, no mínimo:

1. Chaves individuais por aplicação, com rotação e revogação.
2. Rate limits e quotas por cliente e por endpoint.
3. Limites de concorrência e proteção contra abuso e arquivos maliciosos.
4. Monitoramento de consumo, custo do Gemini, erros e latência.
5. Política de retenção, privacidade e uso dos documentos enviados.
6. Versionamento da API e contrato de erros estável.

Não distribua `AI_SERVICE_TOKEN` a clientes finais. Para uma integração nova, entregue credenciais próprias pelo seu backend/gateway, mantendo o segredo interno entre os servidores.
