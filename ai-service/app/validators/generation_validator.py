from pydantic import ValidationError

from app.schemas.question import GenerationResult


def validate_generation(payload: dict, expected_quantity: int) -> GenerationResult:
    try:
        result = GenerationResult.model_validate(payload)
    except ValidationError as error:
        raise ValueError("Resposta estruturada inválida") from error

    if len(result.questoes) != expected_quantity:
        raise ValueError(
            f"O provedor retornou {len(result.questoes)} questões; "
            f"eram esperadas {expected_quantity}"
        )

    return result
