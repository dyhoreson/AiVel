from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


class Difficulty(str, Enum):
    facil = "facil"
    medio = "medio"
    dificil = "dificil"


class Alternative(BaseModel):
    id: str = Field(pattern=r"^[A-E]$")
    texto: str = Field(min_length=1)


class Question(BaseModel):
    enunciado: str = Field(min_length=1)
    alternativas: List[Alternative] = Field(min_length=5, max_length=5)
    resposta_correta: str = Field(pattern=r"^[A-E]$")
    explicacao: str = Field(min_length=1)
    dificuldade: Difficulty
    referencia_conteudo: Optional[str] = None

    @field_validator("alternativas")
    @classmethod
    def validate_alternative_ids(cls, alternatives):
        ids = [alternative.id for alternative in alternatives]
        if len(set(ids)) != 5 or set(ids) != {"A", "B", "C", "D", "E"}:
            raise ValueError("As alternativas devem ser identificadas por A, B, C, D e E")
        return alternatives


class GenerationResult(BaseModel):
    titulo_sugerido: str = Field(min_length=1)
    assunto_principal: str = Field(min_length=1)
    questoes: List[Question]


class GenerationResponse(BaseModel):
    status: str
    resultado: Optional[GenerationResult] = None
    message: Optional[str] = None
