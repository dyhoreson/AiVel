import asyncio
import json

import pytest

from app.generators import provider
from app.generators.provider import parse_provider_response


def test_parses_provider_json_response():
    generated = {
        "titulo_sugerido": "Fundamentos",
        "assunto_principal": "Conceitos",
        "questoes": [],
    }
    payload = {
        "candidates": [
            {
                "finishReason": "STOP",
                "content": {"parts": [{"text": json.dumps(generated)}]},
            }
        ]
    }

    assert parse_provider_response(payload) == generated


def test_reports_token_limit_instead_of_invalid_json():
    payload = {
        "candidates": [
            {
                "finishReason": "MAX_TOKENS",
                "content": {"parts": [{"text": '{"questoes":['}]},
            }
        ]
    }

    with pytest.raises(RuntimeError, match="limite de tokens"):
        parse_provider_response(payload)


def test_reports_blocked_prompt_when_provider_returns_no_candidates():
    payload = {"promptFeedback": {"blockReason": "SAFETY"}}

    with pytest.raises(RuntimeError, match="bloqueou o conteúdo"):
        parse_provider_response(payload)


def test_reports_malformed_json_when_provider_stopped_normally():
    payload = {
        "candidates": [
            {
                "finishReason": "STOP",
                "content": {"parts": [{"text": "not json"}]},
            }
        ]
    }

    with pytest.raises(RuntimeError, match="resposta JSON inválida"):
        parse_provider_response(payload)


def test_generate_requests_structured_output_with_model_token_limit(monkeypatch):
    generated = {
        "titulo_sugerido": "Fundamentos",
        "assunto_principal": "Conceitos",
        "questoes": [],
    }
    requests = []

    class StubResponse:
        status_code = 200

        def json(self):
            return {
                "candidates": [
                    {
                        "finishReason": "STOP",
                        "content": {"parts": [{"text": json.dumps(generated)}]},
                    }
                ]
            }

    class StubAsyncClient:
        def __init__(self, timeout):
            self.timeout = timeout

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc_value, traceback):
            return False

        async def post(self, url, json):
            requests.append(json)
            return StubResponse()

    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
    monkeypatch.setattr(provider.httpx, "AsyncClient", StubAsyncClient)

    result = asyncio.run(provider.GeminiProvider().generate("Material de teste", 50))

    assert result == generated
    generation_config = requests[0]["generationConfig"]
    assert generation_config["responseMimeType"] == "application/json"
    assert generation_config["maxOutputTokens"] == 65536
    prompt = requests[0]["contents"][0]["parts"][0]["text"]
    assert "uma vez cada por A, B, C, D e E" in prompt
    schema = generation_config["responseJsonSchema"]
    assert schema["required"] == [
        "titulo_sugerido",
        "assunto_principal",
        "questoes",
    ]
    question_properties = schema["properties"]["questoes"]["items"]["properties"]
    alternative_id = question_properties["alternativas"]["items"]["properties"]["id"]
    assert alternative_id["enum"] == ["A", "B", "C", "D", "E"]
    assert question_properties["resposta_correta"]["enum"] == ["A", "B", "C", "D", "E"]
