from app.schemas.question import Difficulty
from app.validators.generation_validator import validate_generation


def valid_question(identifier: str = "A"):
    return {
        "enunciado": f"Qual alternativa representa o conteúdo {identifier}?",
        "alternativas": [
            {"id": "A", "texto": "Alternativa A"},
            {"id": "B", "texto": "Alternativa B"},
            {"id": "C", "texto": "Alternativa C"},
            {"id": "D", "texto": "Alternativa D"},
            {"id": "E", "texto": "Alternativa E"},
        ],
        "resposta_correta": "A",
        "explicacao": "Esta alternativa está alinhada ao material fornecido.",
        "dificuldade": Difficulty.facil.value,
        "referencia_conteudo": "Primeira seção",
    }


def test_accepts_expected_quantity():
    payload = {
        "titulo_sugerido": "Fundamentos",
        "assunto_principal": "Conceitos",
        "questoes": [valid_question() for _ in range(50)],
    }

    result = validate_generation(payload, 50)

    assert len(result.questoes) == 50


def test_rejects_wrong_quantity():
    payload = {
        "titulo_sugerido": "Fundamentos",
        "assunto_principal": "Conceitos",
        "questoes": [valid_question()],
    }

    try:
        validate_generation(payload, 50)
    except ValueError as error:
        assert "eram esperadas 50" in str(error)
    else:
        raise AssertionError("Era esperada uma exceção de quantidade")


def test_rejects_invalid_alternative_ids():
    payload = {
        "titulo_sugerido": "Fundamentos",
        "assunto_principal": "Conceitos",
        "questoes": [
            {
                **valid_question(),
                "alternativas": [
                    {"id": "A", "texto": "Uma"},
                    {"id": "A", "texto": "Dupla"},
                    {"id": "C", "texto": "Três"},
                    {"id": "D", "texto": "Quatro"},
                    {"id": "E", "texto": "Cinco"},
                ],
            }
            for _ in range(50)
        ],
    }

    try:
        validate_generation(payload, 50)
    except ValueError as error:
        assert "Resposta estruturada inválida" in str(error)
    else:
        raise AssertionError("Era esperada uma exceção de validação")


def test_rejects_four_alternatives():
    question = valid_question()
    question["alternativas"] = question["alternativas"][:4]
    payload = {
        "titulo_sugerido": "Fundamentos",
        "assunto_principal": "Conceitos",
        "questoes": [question for _ in range(50)],
    }

    try:
        validate_generation(payload, 50)
    except ValueError as error:
        assert "Resposta estruturada inválida" in str(error)
    else:
        raise AssertionError("Era esperada uma exceção de validação")
