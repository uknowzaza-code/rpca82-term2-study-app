"""Extract plain text from downloaded PDF, DOCX, PPTX, and TXT study materials."""

from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path
from typing import Any

import docx
import fitz  # PyMuPDF
from pptx import Presentation

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT_DIR = Path(__file__).resolve().parent.parent
DOWNLOAD_DIR = ROOT_DIR / "raw_materials" / "downloads"
EXTRACTED_DIR = ROOT_DIR / "raw_materials" / "extracted"


def extract_pdf(path: Path) -> tuple[str, int]:
    """Extract text page-by-page from a PDF using PyMuPDF."""
    doc = fitz.open(path)
    pages: list[str] = []
    for idx, page in enumerate(doc, start=1):
        txt = page.get_text("text").strip()
        if txt:
            pages.append(f"--- PAGE {idx} ---\n{txt}")
    page_count = len(doc)
    doc.close()
    return "\n\n".join(pages), page_count


def extract_docx(path: Path) -> tuple[str, int]:
    """Extract paragraphs and tables from a DOCX file."""
    document = docx.Document(path)
    parts: list[str] = []
    for p in document.paragraphs:
        if p.text.strip():
            parts.append(p.text.strip())
    for table in document.tables:
        for row in table.rows:
            row_vals = [c.text.strip().replace("\n", " ") for c in row.cells]
            if any(row_vals):
                parts.append(" | ".join(row_vals))
    return "\n".join(parts), len(document.paragraphs)


def extract_pptx(path: Path) -> tuple[str, int]:
    """Extract slide text from a PPTX deck."""
    prs = Presentation(path)
    slides: list[str] = []
    for idx, slide in enumerate(prs.slides, start=1):
        lines: list[str] = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                for p in shape.text_frame.paragraphs:
                    t = p.text.strip()
                    if t:
                        lines.append(t)
        if lines:
            slides.append(f"--- SLIDE {idx} ---\n" + "\n".join(lines))
    return "\n\n".join(slides), len(prs.slides)


def classify_root_exam(text: str) -> str:
    """Detect which subject the root exam PDF belongs to."""
    if "จราจร" in text or "ใบอนุญาตขับขี่" in text or "ขนส่งทางบก" in text or "รถยนต์" in text:
        return "traffic-2"
    if "วิ.อาญา" in text or "ฟ้องคดีอาญา" in text or "ไต่สวนมูลฟ้อง" in text:
        return "crim-proc-2"
    if "ละเมิด" in text:
        return "torts"
    if "สอบสวน" in text or "พนักงานสอบสวน" in text:
        return "crim-invest"
    return "traffic-2"


def main() -> int:
    EXTRACTED_DIR.mkdir(parents=True, exist_ok=True)
    manifest: list[dict[str, Any]] = []

    for subject_dir in sorted(DOWNLOAD_DIR.iterdir()):
        if not subject_dir.is_dir():
            continue
        subject_id = subject_dir.name

        for file_path in sorted(subject_dir.iterdir()):
            if not file_path.is_file():
                continue
            ext = file_path.suffix.lower()
            target_subject = subject_id
            text = ""
            count = 0
            status = "ok"

            try:
                if ext == ".pdf":
                    text, count = extract_pdf(file_path)
                elif ext == ".docx":
                    text, count = extract_docx(file_path)
                elif ext == ".pptx":
                    text, count = extract_pptx(file_path)
                elif ext in (".txt", ".csv"):
                    text = file_path.read_text(encoding="utf-8", errors="replace")
                    count = len(text.splitlines())
                elif ext == ".doc":
                    status = "unsupported_legacy_doc"
                else:
                    status = "skipped_extension"
            except Exception as exc:
                status = f"error: {exc}"

            if status == "ok" and len(text.strip()) < 80:
                status = "scanned_or_empty"

            if target_subject == "_root_check" and text:
                target_subject = classify_root_exam(text)
                print(f"[classified] {file_path.name} -> {target_subject}", flush=True)

            out_dir = EXTRACTED_DIR / target_subject
            out_dir.mkdir(parents=True, exist_ok=True)
            out_txt = out_dir / f"{file_path.stem}.txt"

            if status in ("ok", "scanned_or_empty"):
                out_txt.write_text(text, encoding="utf-8")

            manifest.append({
                "subject_id": target_subject,
                "source_name": file_path.name,
                "extracted_path": str(out_txt.relative_to(ROOT_DIR)) if out_txt.exists() else "",
                "pages_or_slides": count,
                "char_count": len(text.strip()),
                "status": status,
            })

    # Clean up empty _root_check folder in extracted if present
    root_check_ext = EXTRACTED_DIR / "_root_check"
    if root_check_ext.exists():
        shutil.rmtree(root_check_ext, ignore_errors=True)

    manifest_path = EXTRACTED_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    total = len(manifest)
    ok = sum(1 for m in manifest if m["status"] == "ok")
    scanned = sum(1 for m in manifest if m["status"] == "scanned_or_empty")
    legacy = sum(1 for m in manifest if m["status"] == "unsupported_legacy_doc")
    print(f"Extracted {total} files: {ok} ok, {scanned} scanned_or_empty, {legacy} legacy .doc")
    print(f"Manifest written to {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
