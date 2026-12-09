"""Ponto de entrada do serviço de IA do AIVEL."""

import os
from io import BytesIO
from typing import Literal
from xml.sax.saxutils import escape

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel
from reportlab.lib import colors as pdf_colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.extractors.document_extractor import inspect_and_extract
from app.generators.provider import create_provider
from app.schemas.question import GenerationResponse
from app.validators.generation_validator import validate_generation

load_dotenv()

app = FastAPI(
    title="AIVEL AI Service",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[],
    allow_methods=["POST", "GET"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "aivel-ai-service"}


@app.post("/generate", response_model=GenerationResponse)
async def generate(
    file: UploadFile,
    quantity: int = 50,
    x_ai_service_token: str | None = Header(default=None),
):
    expected_token = os.getenv("AI_SERVICE_TOKEN")
    if expected_token and x_ai_service_token != expected_token:
        raise HTTPException(status_code=401, detail="Token interno inválido")

    if quantity not in {50, 75, 100}:
        raise HTTPException(
            status_code=422,
            detail="Quantidade deve ser 50, 75 ou 100",
        )

    content = await file.read()

    try:
        _, text = inspect_and_extract(file.filename or "", content)
    except (ValueError, OSError) as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

    try:
        provider = create_provider()
        generated = await provider.generate(text, quantity)
        validated = validate_generation(generated, quantity)
    except ValueError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    return GenerationResponse(status="success", resultado=validated)


class PdfCorrectionRequest(BaseModel):
    quiz: dict
    attempt: dict
    responses: list[dict]


class ChallengePdfRequest(BaseModel):
    challenge: dict
    report_type: Literal["em_andamento", "finalizado"]
    progress_total: float
    participants: list[dict]


@app.post("/pdf/correction")
async def correction_pdf(
    payload: PdfCorrectionRequest,
    x_ai_service_token: str | None = Header(default=None),
):
    expected_token = os.getenv("AI_SERVICE_TOKEN")
    if expected_token and x_ai_service_token != expected_token:
        raise HTTPException(status_code=401, detail="Token interno inválido")

    buffer = BytesIO()
    document = SimpleDocTemplate(buffer, pagesize=A4)
    styles = getSampleStyleSheet()
    content = []

    quiz_title = str(payload.quiz.get("titulo", "Quiz"))
    attempt = payload.attempt
    content.append(Paragraph(f"<b>Correção: {quiz_title}</b>", styles["Title"]))
    content.append(Spacer(1, 12))
    content.append(Paragraph(
        f"Nota: {attempt.get('nota', 0)} | "
        f"Acertos: {attempt.get('total_acertos', 0)} | "
        f"Erros: {attempt.get('total_erros', 0)}",
        styles["Heading2"]
    ))
    content.append(Spacer(1, 12))

    for index, response in enumerate(payload.responses, start=1):
        selected = str(response.get("alternativa_selecionada", "-"))
        selected_text = str(response.get("texto_selecionado", ""))
        correct = str(response.get("alternativa_correta", "-"))
        correct_text = str(response.get("texto_correto", ""))
        is_correct = response.get("correta") is True

        content.append(Paragraph(
            f"<b>{index}. {response.get('enunciado', '')}</b>",
            styles["Heading3"]
        ))
        selection_color = "008000" if is_correct else "CC0000"
        content.append(Paragraph(
            f"<font color='#{selection_color}'>Resposta selecionada: "
            f"{selected} - {selected_text}</font>",
            styles["BodyText"]
        ))
        content.append(Paragraph(
            f"<font color='#008000'>Resposta correta: "
            f"{correct} - {correct_text}</font>",
            styles["BodyText"]
        ))
        content.append(Paragraph(
            f"Explicação: {response.get('explicacao', 'Não disponível')}",
            styles["BodyText"]
        ))
        content.append(Spacer(1, 8))

    document.build(content)
    buffer.seek(0)
    return Response(
        content=buffer.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": 'inline; filename="correcao-aivel.pdf"'},
    )


@app.post("/pdf/challenge-report")
async def challenge_report_pdf(
    payload: ChallengePdfRequest,
    x_ai_service_token: str | None = Header(default=None),
):
    expected_token = os.getenv("AI_SERVICE_TOKEN")
    if expected_token and x_ai_service_token != expected_token:
        raise HTTPException(status_code=401, detail="Token interno inválido")

    challenge = payload.challenge
    report_title = (
        "Relatório de desempenho - Em andamento"
        if payload.report_type == "em_andamento"
        else "Relatório de desempenho - Finalizado"
    )
    buffer = BytesIO()
    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=42,
        leftMargin=42,
        topMargin=42,
        bottomMargin=42,
    )
    styles = getSampleStyleSheet()
    content = [
        Paragraph(f"<b>{escape(report_title)}</b>", styles["Title"]),
        Spacer(1, 10),
        Paragraph(f"Desafio: {escape(str(challenge.get('titulo_quiz', 'Quiz')))}", styles["Heading2"]),
        Paragraph(f"Professor: {escape(str(challenge.get('nome_professor', '')))}", styles["BodyText"]),
        Paragraph(
            f"Progresso médio: {payload.progress_total:.2f}% | "
            f"Participantes: {len(payload.participants)}",
            styles["BodyText"],
        ),
        Spacer(1, 14),
    ]

    rows = [["Participante", "Situação", "Questões", "Progresso", "Nota"]]
    for participant in payload.participants:
        score = participant.get("nota")
        rows.append([
            Paragraph(escape(str(participant.get("nome", ""))), styles["BodyText"]),
            escape(str(participant.get("status", "nao_iniciado"))),
            f"{participant.get('questoes_respondidas', 0)}/"
            f"{participant.get('total_questoes', challenge.get('total_questoes', 0))}",
            f"{float(participant.get('progresso', 0)):.2f}%",
            f"{float(score):.2f}" if score is not None else "-",
        ])

    summary = Table(rows, repeatRows=1, colWidths=[150, 88, 70, 65, 52])
    summary.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), pdf_colors.HexColor("#18324A")),
        ("TEXTCOLOR", (0, 0), (-1, 0), pdf_colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, pdf_colors.HexColor("#C7D0D9")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
            pdf_colors.white,
            pdf_colors.HexColor("#F2F5F8"),
        ]),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    content.append(summary)

    for participant in payload.participants:
        content.extend([
            Spacer(1, 16),
            Paragraph(
                f"<b>{escape(str(participant.get('nome', 'Participante')))}</b>",
                styles["Heading2"],
            ),
            Paragraph(
                f"Situação: {escape(str(participant.get('status', 'nao_iniciado')))} | "
                f"Progresso: {float(participant.get('progresso', 0)):.2f}% | "
                f"Nota: {float(participant['nota']):.2f}"
                if participant.get("nota") is not None
                else f"Situação: {escape(str(participant.get('status', 'nao_iniciado')))} | "
                     f"Progresso: {float(participant.get('progresso', 0)):.2f}%",
                styles["BodyText"],
            ),
        ])

        responses = participant.get("respostas") or []
        if not responses:
            content.append(Paragraph("Nenhuma resposta registrada.", styles["BodyText"]))
            continue

        for answer in responses:
            selected = answer.get("alternativa_selecionada") or {}
            correct = answer.get("alternativa_correta") or {}
            question_label = (
                f"<b>{answer.get('ordem', '')}. "
                f"{escape(str(answer.get('enunciado', '')))}</b>"
            )
            content.append(Spacer(1, 6))
            content.append(Paragraph(question_label, styles["BodyText"]))
            content.append(Paragraph(
                f"Resposta: {escape(str(selected.get('id', '-')))} - "
                f"{escape(str(selected.get('texto', '')))} "
                f"({'correta' if answer.get('acertou') else 'incorreta'})",
                styles["BodyText"],
            ))
            if payload.report_type == "finalizado":
                content.append(Paragraph(
                    f"Gabarito: {escape(str(correct.get('id', '-')))} - "
                    f"{escape(str(correct.get('texto', '')))}",
                    styles["BodyText"],
                ))

    document.build(content)
    buffer.seek(0)
    filename = f"relatorio-desafio-{payload.report_type}.pdf"
    return Response(
        content=buffer.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

