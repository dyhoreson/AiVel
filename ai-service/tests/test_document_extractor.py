from io import BytesIO

from docx import Document

from app.extractors.document_extractor import inspect_and_extract


def test_rejects_unsupported_extension():
    try:
        inspect_and_extract("material.txt", b"conteudo")
    except ValueError as error:
        assert "não suportado" in str(error)
    else:
        raise AssertionError("Era esperado um formato não suportado")


def test_rejects_empty_document():
    try:
        inspect_and_extract("material.pdf", b"")
    except ValueError as error:
        assert "vazio" in str(error)
    else:
        raise AssertionError("Era esperado um arquivo vazio")


def test_extracts_docx_text():
    document = Document()
    for index in range(25):
        document.add_paragraph(
            f"Conteúdo educacional de teste número {index}. "
            "Este texto descreve um conceito utilizado no material de estudo."
        )

    buffer = BytesIO()
    document.save(buffer)

    _, text = inspect_and_extract("material.docx", buffer.getvalue())

    assert "Conteúdo educacional" in text
