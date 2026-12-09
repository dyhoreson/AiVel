# AIVEL AI Service

Serviço Python responsável por extrair texto de documentos e gerar questões
por meio de um provedor de IA desacoplado.

## Windows

```powershell
cd ai-service
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Endpoint

- `GET /health`
- `POST /generate?quantity=50`

O upload deve usar `multipart/form-data`, campo `file`, e o cabeçalho
`x-ai-service-token` quando `AI_SERVICE_TOKEN` estiver configurado.

Os arquivos podem ter até 20 MB; PDFs podem ter até 100 páginas.

Configure `GEMINI_API_KEY` no arquivo `.env`, sem incluir a chave no
repositório. Opcionalmente, altere `GEMINI_MODEL` para outro modelo disponível.

## Testes

```powershell
pytest -q
```
