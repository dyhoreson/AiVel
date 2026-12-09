from fastapi.testclient import TestClient

from app.main import app


def test_generates_correction_pdf():
    client = TestClient(app)
    response = client.post(
        "/pdf/correction",
        headers={"x-ai-service-token": "aivel-servico-interno-2026"},
        json={
            "quiz": {"titulo": "Fundamentos"},
            "attempt": {
                "nota": 100,
                "total_acertos": 1,
                "total_erros": 0
            },
            "responses": [
                {
                    "enunciado": "Qual é a resposta correta?",
                    "correta": True,
                    "alternativa_selecionada": "A",
                    "texto_selecionado": "Resposta A",
                    "alternativa_correta": "A",
                    "texto_correto": "Resposta A",
                    "explicacao": "A explicação fundamenta a resposta."
                }
            ]
        }
    )

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/pdf")
    assert response.content.startswith(b"%PDF")


def test_generates_challenge_report_pdf():
    client = TestClient(app)
    response = client.post(
        "/pdf/challenge-report",
        headers={"x-ai-service-token": "aivel-servico-interno-2026"},
        json={
            "challenge": {
                "titulo_quiz": "Fundamentos",
                "nome_professor": "Professora",
                "total_questoes": 1
            },
            "report_type": "finalizado",
            "progress_total": 100,
            "participants": [
                {
                    "nome": "Estudante",
                    "status": "finalizado",
                    "questoes_respondidas": 1,
                    "total_questoes": 1,
                    "progresso": 100,
                    "nota": 100,
                    "respostas": [
                        {
                            "ordem": 1,
                            "enunciado": "Qual é a resposta correta?",
                            "alternativa_selecionada": {"id": "A", "texto": "Resposta A"},
                            "alternativa_correta": {"id": "A", "texto": "Resposta A"},
                            "acertou": True
                        }
                    ]
                }
            ]
        }
    )

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/pdf")
    assert response.content.startswith(b"%PDF")
