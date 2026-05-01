from dataclasses import dataclass
from functools import lru_cache
import os
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

import pdfplumber
from pdfminer.pdfparser import PDFSyntaxError

BACKEND_DIR = Path(__file__).resolve().parents[2]
os.environ.setdefault("PADDLE_PDX_CACHE_HOME", str(BACKEND_DIR / ".paddlex-cache"))
os.environ.setdefault("PADDLE_HOME", str(BACKEND_DIR / ".paddle-cache"))
os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")


@dataclass
class ExtractionResult:
    text: str
    warnings: list[str]


def extract_pdf_text(path: str) -> ExtractionResult:
    warnings: list[str] = []
    text_parts: list[str] = []
    blank_pages: list[int] = []

    try:
        with pdfplumber.open(path) as pdf:
            for index, page in enumerate(pdf.pages):
                page_text = page.extract_text() or ""
                if page_text.strip():
                    text_parts.append(page_text)
                else:
                    blank_pages.append(index)
    except PDFSyntaxError:
        return ExtractionResult(text="", warnings=warnings)
    except Exception:
        return ExtractionResult(text="", warnings=warnings)

    if blank_pages:
        ocr_text, ocr_engine = _extract_blank_pages_with_ocr(path, blank_pages)
        if ocr_text.strip():
            warnings.append(f"OCR was used ({ocr_engine})")
            text_parts.insert(0, ocr_text)
        else:
            warnings.append("OCR unavailable for image-based pages")

    text = "\n".join(part for part in text_parts if part.strip()).strip()
    return ExtractionResult(text=text, warnings=warnings)


def _extract_blank_pages_with_ocr(path: str, page_indexes: list[int]) -> tuple[str, str | None]:
    tesseract_text = _extract_blank_pages_with_tesseract(path, page_indexes)
    if tesseract_text.strip():
        return tesseract_text, "Tesseract"

    paddle_text = _extract_blank_pages_with_paddleocr(path, page_indexes)
    if paddle_text.strip():
        return paddle_text, "PaddleOCR"

    return "", None


def _extract_blank_pages_with_tesseract(path: str, page_indexes: list[int]) -> str:
    if which("tesseract") is None:
        return ""
    try:
        import pypdfium2 as pdfium
        import pytesseract
    except Exception:
        return ""

    try:
        pdf = pdfium.PdfDocument(path)
        text_parts = []
        for position, page_index in enumerate(page_indexes):
            page = pdf[page_index]
            bitmap = page.render(scale=4 if position == 0 else 2)
            image = bitmap.to_pil()
            text_parts.append(pytesseract.image_to_string(image))
        return "\n".join(text_parts)
    except Exception:
        return ""


def _extract_blank_pages_with_paddleocr(path: str, page_indexes: list[int]) -> str:
    try:
        import pypdfium2 as pdfium
    except Exception:
        return ""

    try:
        ocr = _get_paddleocr_reader()
        pdf = pdfium.PdfDocument(path)
        with TemporaryDirectory() as tmp_dir:
            text_parts = []
            for page_index in page_indexes:
                page = pdf[page_index]
                bitmap = page.render(scale=2)
                image = bitmap.to_pil()
                image_path = Path(tmp_dir) / f"page-{page_index + 1}.png"
                image.save(image_path)
                text_parts.append(_read_paddleocr_result(_run_paddleocr(ocr, str(image_path))))
            return "\n".join(part for part in text_parts if part.strip())
    except Exception:
        return ""


@lru_cache(maxsize=1)
def _get_paddleocr_reader():
    from paddleocr import PaddleOCR

    try:
        return PaddleOCR(use_angle_cls=True, lang="en", show_log=False)
    except (TypeError, ValueError):
        try:
            return PaddleOCR(use_textline_orientation=True, lang="en")
        except (TypeError, ValueError):
            return PaddleOCR(lang="en")


def _run_paddleocr(ocr, image_path: str):
    if hasattr(ocr, "ocr"):
        try:
            return ocr.ocr(image_path, cls=True)
        except TypeError:
            return ocr.ocr(image_path)

    if hasattr(ocr, "predict"):
        return ocr.predict(image_path)

    return []


def _read_paddleocr_result(result) -> str:
    lines: list[str] = []
    for page in result or []:
        if not page:
            continue
        if isinstance(page, dict):
            rec_texts = page.get("rec_texts")
            if isinstance(rec_texts, list):
                lines.extend(str(text).strip() for text in rec_texts if str(text).strip())
                continue
        for item in page:
            text = _paddleocr_item_text(item)
            if text:
                lines.append(text)
    return "\n".join(lines)


def _paddleocr_item_text(item) -> str | None:
    if isinstance(item, dict):
        text = item.get("text") or item.get("rec_text")
        return str(text).strip() if text else None

    if isinstance(item, (list, tuple)):
        if len(item) >= 2 and isinstance(item[1], (list, tuple)) and item[1]:
            return str(item[1][0]).strip()
        if len(item) >= 1 and isinstance(item[0], str):
            return item[0].strip()

    return None
