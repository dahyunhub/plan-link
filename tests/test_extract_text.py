from io import BytesIO
import tempfile
import unittest
from zipfile import ZipFile

from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from api import create_app
from extract_text import MAX_UPLOAD_BYTES


def docx(text):
    data = BytesIO()
    with ZipFile(data, "w") as archive:
        archive.writestr("word/document.xml", f'''<w:document
            xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
            <w:body><w:p><w:r><w:t>{text}</w:t></w:r></w:p></w:body>
            </w:document>''')
    return data.getvalue()


def pdf(text):
    doc = PdfWriter()
    page = doc.add_blank_page(width=300, height=200)
    if text:
        font = DictionaryObject({
            NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
        })
        page[NameObject("/Resources")] = DictionaryObject({
            NameObject("/Font"): DictionaryObject({NameObject("/F1"): font}),
        })
        stream = DecodedStreamObject()
        stream.set_data(f"BT /F1 12 Tf 20 40 Td ({text}) Tj ET".encode())
        page.replace_contents(stream)
    data = BytesIO()
    doc.write(data)
    return data.getvalue()


class ExtractTextTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.client = TestClient(create_app(directory.name))

    def upload(self, name, data):
        return self.client.post("/api/extract-text", files={"file": (name, data)})

    def test_extracts_docx_and_searchable_pdf(self):
        self.assertEqual(self.upload("회의록.docx", docx("회의 결정 사항입니다.")).json(),
                         {"text": "회의 결정 사항입니다."})
        self.assertEqual(self.upload("plan.PDF", pdf("Product review draft")).json(),
                         {"text": "Product review draft"})

    def test_rejects_empty_invalid_unsupported_and_oversized_files(self):
        self.assertEqual(self.upload("scan.pdf", pdf("")).status_code, 422)
        self.assertEqual(self.upload("invalid.docx", b"invalid").status_code, 422)
        self.assertEqual(self.upload("plan.hwp", b"unsupported").status_code, 415)
        self.assertEqual(self.upload("plan.pdf", b"x" * (MAX_UPLOAD_BYTES + 1)).status_code, 413)
        self.assertEqual(self.upload("plan.docx", docx("x" * 30_001)).status_code, 413)
