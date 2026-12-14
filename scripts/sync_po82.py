"""Sync past-exam guides (รวมโผเพื่อ82) from Google Drive into raw_materials/downloads/po-82."""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

GDRIVE_BIN = shutil.which("gdrive") or "gdrive"

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

ROOT_DIR = Path(__file__).resolve().parent.parent
DOWNLOAD_DIR = ROOT_DIR / "raw_materials" / "downloads" / "po-82"

PO82_ROOT_FOLDER_ID = "1QG7PYctTH9qlAR8vGZP5pqtV8csI78A0"

FOLDER_NAME_TO_SUBJECT: dict[str, str] = {
    "กฎหมายที่มีโทษทางอาญาในสถานการณ์ปัจจุบัน": "special-crim",
    "กฎหมายลักษณะการละเมิดฯ (นบ.)": "torts",
    "กฎหมายวิธีพิจารณาความอาญา 2": "crim-proc-2",
    "การทะเบียนประวัติอาชญากร": "crim-records",
    "การบังคับใช้กฎหมายจราจร": "traffic-2",
    "การสอบสวนคดีอาญาเบื้องต้น": "crim-invest",
    "จิตวิทยาสำหรับงานตำรวจ": "psychology",
    "ประวัติศาสตร์กฎหมายไทย(นบ.)": "legal-history",
    "อาชญากรรมทางเทคโนโลยี": "cybercrime",
    "เศรษฐศาสตร์ การคลังและงบประมาณ": "sufficiency-econ",
}

SKIP_EXTENSIONS = {".mov", ".mp4", ".jpg", ".jpeg", ".png", ".gif", ".zip", ".rar", ".7z", ".exe"}
RETRY_DELAYS = [3, 8, 20, 40, 60]
CALL_INTERVAL_SEC = 0.35


def sanitize_filename(name: str) -> str:
    """Sanitize a filename for Windows paths."""
    cleaned = re.sub(r'[<>:"/\\|?*]', "_", name).strip().rstrip(".")
    return cleaned or "unnamed_file"


def run_gdrive(args: list[str]) -> subprocess.CompletedProcess[str]:
    """Run bare gdrive CLI sequentially with rate-limit retry and exponential backoff."""
    cmd = [GDRIVE_BIN, *args]
    last_proc: subprocess.CompletedProcess[str] | None = None
    for attempt in range(len(RETRY_DELAYS) + 1):
        time.sleep(CALL_INTERVAL_SEC)
        proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        last_proc = proc
        if proc.returncode == 0:
            return proc
        err = (proc.stderr or "") + (proc.stdout or "")
        is_rate_limit = "rateLimitExceeded" in err or "Error 403" in err or "429" in err
        if is_rate_limit and attempt < len(RETRY_DELAYS):
            wait_sec = RETRY_DELAYS[attempt]
            print(f"  [rate-limit] retrying in {wait_sec}s: {' '.join(args)}", flush=True)
            time.sleep(wait_sec)
            continue
        return proc
    assert last_proc is not None
    return last_proc


def list_folder(folder_id: str) -> list[dict[str, Any]]:
    """List items in a Google Drive folder as parsed JSON."""
    proc = run_gdrive(["readonly", "ls", folder_id, "--max", "200", "--json"])
    if proc.returncode != 0:
        print(f"  [warn] failed to list folder {folder_id}: {proc.stderr.strip()}", flush=True)
        return []
    raw = proc.stdout.strip()
    if not raw:
        return []
    data = json.loads(raw)
    return data if isinstance(data, list) else []


def get_file_info(file_id: str) -> dict[str, Any] | None:
    """Fetch metadata for a single file."""
    proc = run_gdrive(["readonly", "info", file_id, "--json"])
    if proc.returncode != 0:
        print(f"  [warn] failed info {file_id}: {proc.stderr.strip()}", flush=True)
        return None
    raw = proc.stdout.strip()
    return json.loads(raw) if raw else None


def should_skip_item(name: str, mime: str) -> bool:
    """Skip media and archive files."""
    lower = name.lower()
    for ext in SKIP_EXTENSIONS:
        if lower.endswith(ext):
            return True
    if mime.startswith(("video/", "image/", "audio/")):
        return True
    return False


def make_unique_filename(base_name: str, item_id: str, seen_names: set[str]) -> str:
    """Avoid collisions from trailing spaces/dots by appending _{item_id[:6]} before extension."""
    norm_key = base_name.lower()
    if norm_key not in seen_names:
        seen_names.add(norm_key)
        return base_name
    p = Path(base_name)
    unique_name = f"{p.stem}_{item_id[:6]}{p.suffix}"
    seen_names.add(unique_name.lower())
    return unique_name


def download_item(
    item: dict[str, Any],
    dest_dir: Path,
    subject_id: str,
    seen_names: set[str],
    seen_ids: set[str],
    visited_folders: set[str],
    manifest: list[dict[str, Any]],
) -> None:
    """Download or export a Drive item, recursively traversing folders and shortcuts."""
    item_id = item.get("id", "")
    name = item.get("name", "unnamed")
    mime = item.get("mimeType", "")

    if not item_id:
        return

    if mime == "application/vnd.google-apps.shortcut":
        details = item.get("shortcutDetails") or {}
        target_id = details.get("targetId")
        target_mime = details.get("targetMimeType", "")
        if not target_id:
            return
        if target_mime == "application/vnd.google-apps.folder":
            traverse_folder(target_id, dest_dir, subject_id, seen_names, seen_ids, visited_folders, manifest)
            return
        info = get_file_info(target_id)
        if info:
            download_item(info, dest_dir, subject_id, seen_names, seen_ids, visited_folders, manifest)
        return

    if mime == "application/vnd.google-apps.folder":
        traverse_folder(item_id, dest_dir, subject_id, seen_names, seen_ids, visited_folders, manifest)
        return

    if item_id in seen_ids:
        return
    seen_ids.add(item_id)

    if should_skip_item(name, mime):
        return

    safe_name = sanitize_filename(name)

    if mime == "application/vnd.google-apps.document":
        base_out = f"{safe_name}.txt" if not safe_name.lower().endswith(".txt") else safe_name
        action = ["readonly", "export", item_id]
        extra_tail = ["--format", "txt"]
    elif mime == "application/vnd.google-apps.presentation":
        base_out = f"{safe_name}.pdf" if not safe_name.lower().endswith(".pdf") else safe_name
        action = ["readonly", "export", item_id]
        extra_tail = ["--format", "pdf"]
    elif mime == "application/vnd.google-apps.spreadsheet":
        base_out = f"{safe_name}.csv" if not safe_name.lower().endswith(".csv") else safe_name
        action = ["readonly", "export", item_id]
        extra_tail = ["--format", "csv"]
    else:
        base_out = safe_name
        action = ["readonly", "download", item_id, "--out"]
        extra_tail = []

    out_name = make_unique_filename(base_out, item_id, seen_names)
    dest_dir.mkdir(parents=True, exist_ok=True)
    out_path = dest_dir / out_name

    if out_path.exists() and out_path.stat().st_size > 0:
        manifest.append({
            "subject_id": subject_id,
            "id": item_id,
            "name": name,
            "local_path": str(out_path.relative_to(ROOT_DIR)),
            "mimeType": mime,
            "status": "cached",
        })
        return

    if action[1] == "export":
        cmd_args = [*action, str(out_path), *extra_tail]
    else:
        cmd_args = [*action, str(out_path)]

    print(f"  [dl] {subject_id}: {out_name}", flush=True)
    proc = run_gdrive(cmd_args)
    status = "downloaded" if proc.returncode == 0 and out_path.exists() else "error"
    if status == "error":
        print(f"  [err] {out_name}: {proc.stderr.strip()}", flush=True)

    manifest.append({
        "subject_id": subject_id,
        "id": item_id,
        "name": name,
        "local_path": str(out_path.relative_to(ROOT_DIR)) if out_path.exists() else "",
        "mimeType": mime,
        "status": status,
    })


def traverse_folder(
    folder_id: str,
    dest_dir: Path,
    subject_id: str,
    seen_names: set[str],
    seen_ids: set[str],
    visited_folders: set[str],
    manifest: list[dict[str, Any]],
) -> None:
    """Recursively download items from a Google Drive folder."""
    if folder_id in visited_folders:
        return
    visited_folders.add(folder_id)

    items = list_folder(folder_id)
    for item in items:
        download_item(item, dest_dir, subject_id, seen_names, seen_ids, visited_folders, manifest)


def main() -> int:
    DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
    manifest: list[dict[str, Any]] = []
    root_items = list_folder(PO82_ROOT_FOLDER_ID)
    if not root_items:
        print("[error] No folders found in รวมโผเพื่อ82 root.", flush=True)
        return 1

    seen_ids: set[str] = set()
    for item in sorted(root_items, key=lambda x: x.get("name", "")):
        folder_name = item.get("name", "").strip()
        folder_id = item.get("id", "")
        mime = item.get("mimeType", "")
        if mime != "application/vnd.google-apps.folder":
            continue
        subject_id = FOLDER_NAME_TO_SUBJECT.get(folder_name)
        if not subject_id:
            print(f"[warn] Unmapped folder '{folder_name}' ({folder_id}), skipping.", flush=True)
            continue
        print(f"=== Syncing {subject_id} ({folder_name}) ===", flush=True)
        dest_dir = DOWNLOAD_DIR / subject_id
        seen_names: set[str] = set()
        visited_folders: set[str] = set()
        traverse_folder(folder_id, dest_dir, subject_id, seen_names, seen_ids, visited_folders, manifest)

    manifest_path = DOWNLOAD_DIR / "download_manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    ok_count = sum(1 for m in manifest if m["status"] in ("downloaded", "cached"))
    err_count = sum(1 for m in manifest if m["status"] == "error")
    print(f"\nDone: {ok_count} files ready, {err_count} errors. Manifest: {manifest_path}", flush=True)
    return 0 if err_count == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
