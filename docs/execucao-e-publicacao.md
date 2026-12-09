# Execução e publicação

## Banco local

Com Docker Desktop instalado no Windows:

```powershell
docker compose up -d postgres
```

Configure `backend/.env`:

```text
DATABASE_URL=postgresql://aivel:altere-esta-senha@localhost:5432/aivel
JWT_SECRET=gere-uma-chave-longa-e-aleatoria
AI_SERVICE_URL=http://localhost:8000
AI_SERVICE_TOKEN=mesmo-token-do-servico-python
```

Execute as migrações na sequência:

```powershell
Get-Content migrations/*.sql -Raw | docker exec -i aivel-postgres-1 psql -U aivel -d aivel
```

A ordem alfabética dos arquivos deve formar 001, 002, 003 e 004.

## Serviços

```powershell
cd backend
npm.cmd run dev
```

```powershell
cd ai-service
.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

```powershell
cd frontend
npx.cmd expo start
```

## Build Android

O build de distribuição requer conta Expo/EAS.

```powershell
npx.cmd expo install --check
npx.cmd expo export --platform android --output-dir dist/android
npx.cmd eas build --platform android
```

Não publique chaves reais no repositório ou em `app.json`.
