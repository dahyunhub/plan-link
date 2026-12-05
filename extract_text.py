"""Extract bounded plain text from Word and searchable PDF uploads."""
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile, ZipFile
from xml.etree.ElementTree import ParseError

from defusedxml import ElementTree
from defusedxml.common import DefusedXmlException
from pypdf import PdfReader
from pypdf.errors import PyPdfError

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_DOCUMENT_CHARACTERS = 30_000
MAX_DOCX_XML_BYTES = 4 * 1024 * 1024
MAX_PDF_PAGES = 200
WORD = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


class ExtractionError(Exception):
    def __init__(self, message, status=422):
        super().__init__(message)
        self.status = status


def docx_paragraphs(data):
    with ZipFile(BytesIO(data)) as archive:
        info = archive.getinfo("word/document.xml")
        if info.file_size > MAX_DOCX_XML_BYTES:
            raise ExtractionError("Word 본문이 너무 커요. 파일을 나눠 올려 주세요.", 413)
        root = ElementTree.fromstring(archive.read(info))
        body = root.find(f"{WORD}body")
        if body is None:
            return
        for paragraph in body.iter(f"{WORD}p"):
            parts = []
            for node in paragraph.iter():
                if node.tag == f"{WORD}t":
                    parts.append(node.text or "")
                elif node.tag == f"{WORD}tab":
                    parts.append("\t")
                elif node.tag in (f"{WORD}br", f"{WORD}cr"):
                    parts.append("\n")
            yield "".join(parts)


def pdf_pages(data):
    reader = PdfReader(BytesIO(data))
    if reader.is_encrypted:
        raise ExtractionError("암호가 걸린 PDF예요. 암호를 해제하거나 내용을 붙여넣어 주세요.")
    if len(reader.pages) > MAX_PDF_PAGES:
        raise ExtractionError("PDF는 최대 200쪽까지 읽을 수 있어요. 파일을 나눠 주세요.", 413)
    for page in reader.pages:
        yield page.extract_text() or ""


def extract_text(filename, data):
    suffix = Path(filename).suffix.lower()
    if suffix not in (".docx", ".pdf"):
        raise ExtractionError("DOCX 또는 PDF 파일을 올려 주세요.", 415)
    if len(data) > MAX_UPLOAD_BYTES:
        raise ExtractionError("10MB 이하 파일만 올릴 수 있어요.", 413)
    if suffix == ".pdf" and not data.startswith(b"%PDF-"):
        raise ExtractionError("PDF 형식을 확인할 수 없어요.")
    parts, length = [], 0
    try:
        for text in (pdf_pages(data) if suffix == ".pdf" else docx_paragraphs(data)):
            length += len(text) + bool(parts)
            if length > MAX_DOCUMENT_CHARACTERS:
                raise ExtractionError("추출한 문서가 30,000자를 넘어요. 파일을 나눠 주세요.", 413)
            parts.append(text)
    except (PyPdfError, BadZipFile, KeyError, ParseError, DefusedXmlException,
            RuntimeError, ValueError, TypeError, IndexError, OSError) as error:
        raise ExtractionError("파일을 읽을 수 없어요. 형식을 확인하거나 내용을 붙여넣어 주세요.") from error
    text = "\n".join(parts).strip()
    if not text:
        raise ExtractionError("파일에서 글자를 찾지 못했어요. 스캔 문서라면 내용을 직접 붙여넣어 주세요.")
    return text
