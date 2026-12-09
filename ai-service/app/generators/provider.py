import json
import os
from abc import ABC, abstractmethod
from typing import Any, Dict

import httpx


GENERATION_JSON_SCHEMA = {
    "type": "object",
    "properties": {
        "titulo_sugerido": {"type": "string"},
        "assunto_principal": {"type": "string"},
        "questoes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "enunciado": {"type": "string"},
                    "alternativas": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "id": {
                                    "type": "string",
                                    "enum": ["A", "B", "C", "D", "E"],
                                },
                                "texto": {"type": "string"},
                            },
                            "required": ["id", "texto"],
                        },
                    },
                    "resposta_correta": {
                        "type": "string",
                        "enum": ["A", "B", "C", "D", "E"],
                    },
                    "explicacao": {"type": "string"},
                    "dificuldade": {
                        "type": "string",
                        "enum": ["facil", "medio", "dificil"],
                    },
                    "referencia_conteudo": {"type": "string"},
                },
                "required": [
                    "enunciado",
                    "alternativas",
                    "resposta_correta",
                    "explicacao",
                    "dificuldade",
                    "referencia_conteudo",
                ],
            },
        },
    },
    "required": ["titulo_sugerido", "assunto_principal", "questoes"],
}


class AIProvider(ABC):
    @abstractmethod
    async def generate(self, text: str, quantity: int) -> Dict[str, Any]:
        raise NotImplementedError


class GeminiProvider(AIProvider):
    def __init__(self) -> None:
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.model = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")

    async def generate(self, text: str, quantity: int) -> Dict[str, Any]:
        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY não configurada")

        prompt = (
            "Você é um gerador de questões educacionais. Use somente o material fornecido. "
            f"Gere exatamente {quantity} questões de múltipla escolha, uma correta por questão, "
            "com exatamente cinco alternativas, identificadas uma vez cada por A, B, C, D e E, "
            "explicação curta, dificuldade e referência quando possível. "
            "Se não houver referência específica, use uma string vazia. "
            "Não invente fatos nem repita significado. Responda somente com JSON válido no formato "
            '{"titulo_sugerido":"", "assunto_principal":"", "questoes":[...]}. '
            f"\n\nMATERIAL:\n{text}"
        )

        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent?key={self.api_key}"
        )
        generation_config = {
            "responseMimeType": "application/json",
            "responseJsonSchema": GENERATION_JSON_SCHEMA,
            "temperature": 0.2,
        }
        if self.model == "gemini-3.1-flash-lite":
            generation_config["maxOutputTokens"] = 65536

        async with httpx.AsyncClient(timeout=120) as client:
            response = await client.post(
                url,
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": generation_config,
                }
            )

        if response.status_code >= 400:
            raise RuntimeError(f"O provedor de IA retornou HTTP {response.status_code}")

        try:
            payload = response.json()
        except ValueError as error:
            raise RuntimeError("O provedor retornou uma resposta inválida") from error

        return parse_provider_response(payload)


def parse_provider_response(payload: Dict[str, Any]) -> Dict[str, Any]:
    if not isinstance(payload, dict):
        raise RuntimeError("O provedor retornou uma resposta inválida")

    candidates = payload.get("candidates")
    if not isinstance(candidates, list) or not candidates:
        prompt_feedback = payload.get("promptFeedback")
        block_reason = (
            prompt_feedback.get("blockReason")
            if isinstance(prompt_feedback, dict)
            else None
        )
        if block_reason:
            raise RuntimeError(f"O provedor bloqueou o conteúdo ({block_reason})")
        raise RuntimeError("O provedor não retornou conteúdo para gerar o quiz")

    candidate = candidates[0]
    if not isinstance(candidate, dict):
        raise RuntimeError("O provedor retornou uma resposta inválida")

    finish_reason = candidate.get("finishReason")
    if finish_reason in {"MAX_TOKENS", "CONTINUATION"}:
        raise RuntimeError(
            "A geração foi interrompida pelo limite de tokens; "
            "tente um documento menor ou gere menos questões"
        )
    if finish_reason and finish_reason not in {"STOP", "FINISH_REASON_UNSPECIFIED"}:
        raise RuntimeError(f"O provedor interrompeu a geração ({finish_reason})")

    content = candidate.get("content")
    parts = content.get("parts") if isinstance(content, dict) else None
    if not isinstance(parts, list):
        raise RuntimeError("O provedor retornou conteúdo vazio")

    generated_text = "".join(
        part["text"]
        for part in parts
        if isinstance(part, dict) and isinstance(part.get("text"), str)
    )
    if not generated_text:
        raise RuntimeError("O provedor retornou conteúdo vazio")

    try:
        generated = json.loads(generated_text)
    except json.JSONDecodeError as error:
        raise RuntimeError("O provedor retornou uma resposta JSON inválida") from error

    if not isinstance(generated, dict):
        raise RuntimeError("O provedor retornou uma resposta JSON inválida")

    return generated


def create_provider() -> AIProvider:
    provider_name = os.getenv("AI_PROVIDER", "gemini").lower()
    if provider_name == "gemini":
        return GeminiProvider()
    raise RuntimeError("Provedor de IA não configurado")
