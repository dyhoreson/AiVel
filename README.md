# AIVEL

AIVEL é uma plataforma de estudos que transforma documentos em quizzes,
permite estudar pela biblioteca pessoal e pela comunidade e acompanha o
desempenho do estudante.

## Estrutura

- `frontend/`: aplicativo mobile React Native com Expo.
- `backend/`: API principal Node.js com Express.
- `ai-service/`: processamento e geração de questões em Python com FastAPI.
- `docs/`: documentação técnica do projeto.

## Serviços

- Frontend: React Native + Expo
- Backend: Node.js + Express + PostgreSQL
- IA: Python + FastAPI + Pydantic
- Autenticação: JWT ou integração segura de provedor
- Arquivos: armazenamento de objetos

## Status

Etapa 1 concluída: planejamento do produto, regras iniciais e arquitetura
registrados em `docs/`.

Etapa 2 concluída: migração inicial do PostgreSQL, API Express e autenticação
JWT de cadastro, login e perfil implementadas no backend.

Etapa 3 concluída: FastAPI, extração de PDF/DOCX/XLSX/PPTX, validação Pydantic
e camada Gemini preparada no serviço de IA.

Etapa 4 concluída: backend recebe uploads, encaminha documentos ao serviço de
IA e persiste quizzes, questões e alternativas no PostgreSQL.

Etapa 5 concluída: aplicativo Expo com autenticação, dashboard, criação de
quiz, biblioteca inicial, execução de questão e tela de conclusão implementados.

Etapa 6 concluída: biblioteca, publicação voluntária, pesquisa comunitária,
salvamento, retirada da comunidade e denúncias implementados.

Etapa 7 concluída: tentativas persistidas, correção no backend, gabarito,
PDF de correção e estatísticas implementados.

Etapa 8 concluída na extensão local disponível: testes ampliados, auditoria,
documentação de execução, Docker Compose e bundle Android de verificação.

O PostgreSQL não está instalado neste ambiente e não foi possível executar
migrações reais. Docker, conta Expo/EAS e variáveis de produção são pré-
requisitos para o build e publicação finais.

## Instalação prevista no Windows

### Frontend

Use Node.js 24.3 or newer within the versions supported by Expo SDK 58.

```powershell
cd frontend
npm install
npm start
```

### Backend

```powershell
cd backend
npm install
npm run dev
```

### Serviço de IA

```powershell
cd ai-service
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Consulte `docs/plano-produto.md` antes de iniciar implementações.


