# Arquitetura

O projeto será dividido em três serviços independentes:

1. `frontend/`: interface mobile.
2. `backend/`: autenticação, autorização, banco de dados e regras da aplicação.
3. `ai-service/`: leitura de documentos e geração de questões.

O frontend se comunica com o backend por HTTPS/JSON. O backend usa PostgreSQL
como fonte principal de dados e encaminha arquivos ao serviço de IA quando
necessário. As chaves de IA devem permanecer apenas no serviço Python.

## Limites da primeira versão

- Formatos aceitos: PDF, DOCX, XLSX e PPTX.
- Quantidades de questões: 50, 75 ou 100.
- O backend valida extensão, tipo real e tamanho.
- O serviço de IA valida conteúdo suficiente antes de gerar questões.
- Uma chave interna autoriza chamadas do backend ao serviço de IA.
- Arquivos enviados não são publicados na comunidade automaticamente.

