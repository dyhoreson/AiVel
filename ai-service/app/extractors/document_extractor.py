from pathlib import Path
from typing import Tuple

import fitz
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation


SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".xlsx", ".pptx"}


def inspect_and_extract(filename: str, content: bytes) -> Tuple[str, str]:
    suffix = Path(filename).suffix.lower()

    if suffix not in SUPPORTED_EXTENSIONS:
        raise ValueError("Formato de arquivo não suportado")

    if len(content) == 0:
        raise ValueError("O arquivo está vazio")

    if len(content) > 20 * 1024 * 1024:
        raise ValueError("O arquivo excede o limite de 20 MB")

    if suffix == ".pdf":
        return suffix, extract_pdf(content)
    if suffix == ".docx":
        return suffix, extract_docx(content)
    if suffix == ".xlsx":
        return suffix, extract_xlsx(content)
    return suffix, extract_pptx(content)


def extract_pdf(content: bytes) -> str:
    with fitz.open(stream=content, filetype="pdf") as document:
        if document.needs_pass:
            raise ValueError("PDF protegido por senha")

        if len(document) > 100:
            raise ValueError("O PDF excede o limite de 100 páginas")

        text = "\n".join(page.get_text("text") for page in document)

    return validate_extracted_text(text)


def extract_docx(content: bytes) -> str:
    from io import BytesIO

    document = Document(BytesIO(content))
    parts = [paragraph.text for paragraph in document.paragraphs]

    for table in document.tables:
        for row in table.rows:
            parts.append(" | ".join(cell.text for cell in row.cells))

    return validate_extracted_text("\n".join(parts))


def extract_xlsx(content: bytes) -> str:
    from io import BytesIO

    workbook = load_workbook(BytesIO(content), data_only=True, read_only=True)
    parts = []

    for sheet in workbook.worksheets:
        parts.append(f"Planilha: {sheet.title}")
        for row in sheet.iter_rows(values_only=True):
            values = [str(value) for value in row if value is not None]
            if values:
                parts.append(" | ".join(values))

    return validate_extracted_text("\n".join(parts))


def extract_pptx(content: bytes) -> str:
    from io import BytesIO

    presentation = Presentation(BytesIO(content))
    parts = []

    for index, slide in enumerate(presentation.slides, start=1):
        parts.append(f"Slide {index}")
        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text.strip():
                parts.append(shape.text)

    return validate_extracted_text("\n".join(parts))


def validate_extracted_text(text: str) -> str:
    cleaned = "\n".join(line.strip() for line in text.splitlines() if line.strip())

    if len(cleaned) < 300:
        raise ValueError("Conteúdo insuficiente para gerar questões confiáveis")

    return cleaned[:150000]
