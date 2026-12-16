"""Sync study materials for all 11 RPCA 82 Year 2 Term 2 subjects from Google Drive."""

from __future__ import annotations

import datetime
import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

GDRIVE_BIN = shutil.which("gdrive") or "gdrive"

# Ensure UTF-8 stdout/stderr on Windows PowerShell
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

ROOT_DIR = Path(__file__).resolve().parent.parent
DOWNLOAD_DIR = ROOT_DIR / "raw_materials" / "downloads"
TERM2_ROOT_FOLDER_ID = "1AmM0Sd6hhOUJLh3DBIW-Zglv9XWLRXlG"

SUBJECT_SOURCES: dict[str, list[dict[str, str]]] = {
    "crim-proc-2": [
        {"type": "folder", "id": "1lfrzwSUk9DBr0IJECjjTijcMD_ndZquZ", "label": "วิอาญา ๒"},
        {"type": "file", "id": "1CU4k4RkyeUsOcHEzYE229xksJZg17-89", "label": "มาตราวิอาญา2โดยจ่าริว82.pdf"},
    ],
    "special-crim": [
        {"type": "folder", "id": "1ptotKrjxAQzeUeUdRz43xtBPT7ZZ0xJq", "label": "กม.ที่มีโทษทางอาญาในปัจจุบัน"}
    ],
    "torts": [
        {"type": "folder", "id": "1mvVNzlKjI9uqiW6txJNiDW1Ee2btCUSR", "label": "กม.ลักษณะละเมิด"}
    ],
    "nobor": [
        {"type": "folder", "id": "1SLk_Vw-bIrGHmY91wk9acSsgEb-lWaOx", "label": "นอบแ (แยกวิชาต่างหาก)"}
    ],
    "crim-invest": [
        {"type": "folder", "id": "1k1sZ9tJDAkiKG9jFBQB8T1R6AhC5VlnA", "label": "สอบสวนคดีอาญาเบื้องต้น"},
        {"type": "folder", "id": "1hnQzjKDek9L1GDFtmAwi5MUalXFx6Bs2", "label": "พ.ต.ท.ณัฐวุฒิ ผิวบัวคำ 2569 (Shortcut)"},
    ],
    "traffic-2": [
        {"type": "folder", "id": "1YgQGxz9HEjAMRDZFGUIHbEYgEA6jJi_V", "label": "จราจร ๒"}
    ],
    "cybercrime": [
        {"type": "folder", "id": "1yifW7f2KAvkH7p1X4ha-7n-UikJ0Bt51", "label": "อาชญาเทคโน"}
    ],
    "crim-records": [
        {"type": "folder", "id": "1q-WUvz-3qChIDKWUQ9O0P1Ax8pVm2VIg", "label": "ทะเบียนประวัติ"}
    ],
    "legal-history": [
        {"type": "folder", "id": "1ST205mEtatvvp0GKcryBBz1nRUAOKjxo", "label": "ประวัติศาสตร์"},
        {"type": "folder", "id": "1g3hccaft7xGbCh6XoJ9eZl3zkKLwjrto", "label": "422202 ประวัติศาสตร์กฎหมายไทย (นรต.82)"},
    ],
    "psychology": [
        {"type": "folder", "id": "1gLHlE_YjE1d1YQVSDk45DT8JNVI_1Amk", "label": "จิตวิทยา"}
    ],
    "sufficiency-econ": [
        {"type": "folder", "id": "1Uk2Uk7FpyolX9JsHv_7AKp0Tw934X5--", "label": "เศรษฐกิจพอเพียง"}
    ],
    "_root_check": [
        {"type": "file", "id": "1i74c0f8BtHqA_i5p7zs-RFpGxcF-tRMu", "label": "ข้อสอบ_ชุดที่2_20ข้อ.docx.pdf"}
    ],
}

EXCLUDED_FOLDER_IDS = {
    "1HRjvkJbFi-N_J2tY_okT9ksoe3FD8pcR",  # ส่งงานประวัติศาสตร์ 20 พย
    "1Fnm4ii8BsFt2Tmyqp97P3o-54flNolEO",  # รุ่น 82 ปี 2 -69 แบบ 4.xlsx (roster spreadsheet)
    "1fBd-EnID3tFedxqh24x8SagUlDwHWhrQ",  # Shortcut already synced under crim-invest
}

SKIP_EXTENSIONS = {".mov", ".mp4", ".jpg", ".jpeg", ".png", ".gif", ".zip", ".rar", ".7z", ".exe"}
RETRY_DELAYS = [5, 12, 25, 45, 60]
CALL_INTERVAL_SEC = 0.5


def parse_drive_mtime(modified_time: str | None) -> float | None:
    """Parse an ISO-8601 UTC modifiedTime string from Google Drive into a POSIX timestamp."""
    if not modified_time:
        return None
    try:
        dt = datetime.datetime.fromisoformat(modified_time.replace("Z", "+00:00"))
        return dt.timestamp()
    except ValueError:
        return None


def check_term2_root() -> list[dict[str, str]]:
    """Inspect Term 2 root folder for any newly added top-level folders or files not in SUBJECT_SOURCES."""
    known_ids = {
        src["id"]
        for sources in SUBJECT_SOURCES.values()
        for src in sources
    }
    known_ids.update(EXCLUDED_FOLDER_IDS)

    items = list_folder(TERM2_ROOT_FOLDER_ID)
    new_root_items: list[dict[str, str]] = []
    for item in items:
        item_id = item.get("id", "")
        if not item_id or item_id in known_ids:
            continue
        new_root_items.append({
            "id": item_id,
            "name": item.get("name", "unnamed"),
            "mimeType": item.get("mimeType", ""),
        })
    return new_root_items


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
    """Skip media, archives, and project group roster folders."""
    lower = name.lower()
    for ext in SKIP_EXTENSIONS:
        if lower.endswith(ext):
            return True
    if mime.startswith(("video/", "image/", "audio/")):
        return True
    return False


def download_item(
    item: dict[str, Any],
    dest_dir: Path,
    subject_id: str,
    seen_names: set[str],
    visited_folders: set[str],
    manifest: list[dict[str, Any]],
) -> None:
    """Download or export a Drive item, recursively traversing folders and shortcuts."""
    item_id = item.get("id", "")
    name = item.get("name", "unnamed")
    mime = item.get("mimeType", "")

    if not item_id or item_id in EXCLUDED_FOLDER_IDS:
        return

    if mime == "application/vnd.google-apps.shortcut":
        details = item.get("shortcutDetails") or {}
        target_id = details.get("targetId")
        target_mime = details.get("targetMimeType", "")
        if not target_id:
            return
        if target_mime == "application/vnd.google-apps.folder":
            traverse_folder(target_id, dest_dir, subject_id, seen_names, visited_folders, manifest)
            return
        info = get_file_info(target_id)
        if info:
            download_item(info, dest_dir, subject_id, seen_names, visited_folders, manifest)
        return

    if mime == "application/vnd.google-apps.folder":
        # Skip student project group folder under psychology
        if subject_id == "psychology" and name.strip() == "โครงงาน":
            return
        traverse_folder(item_id, dest_dir, subject_id, seen_names, visited_folders, manifest)
        return

    if should_skip_item(name, mime):
        return

    safe_name = sanitize_filename(name)

    # Google native docs/slides/sheets -> export
    if mime == "application/vnd.google-apps.document":
        out_name = f"{safe_name}.txt" if not safe_name.lower().endswith(".txt") else safe_name
        action = ["readonly", "export", item_id]
        extra_tail = ["--format", "txt"]
    elif mime == "application/vnd.google-apps.presentation":
        out_name = f"{safe_name}.pdf" if not safe_name.lower().endswith(".pdf") else safe_name
        action = ["readonly", "export", item_id]
        extra_tail = ["--format", "pdf"]
    elif mime == "application/vnd.google-apps.spreadsheet":
        out_name = f"{safe_name}.csv" if not safe_name.lower().endswith(".csv") else safe_name
        action = ["readonly", "export", item_id]
        extra_tail = ["--format", "csv"]
    else:
        out_name = safe_name
        action = ["readonly", "download", item_id, "--out"]
        extra_tail = []

    norm_key = out_name.lower()
    if norm_key in seen_names:
        print(f"  [dedup] skipping duplicate {out_name}", flush=True)
        return
    seen_names.add(norm_key)

    dest_dir.mkdir(parents=True, exist_ok=True)
    out_path = dest_dir / out_name
    drive_mtime = parse_drive_mtime(item.get("modifiedTime"))
    is_update = False

    if out_path.exists() and out_path.stat().st_size > 0:
        local_mtime = out_path.stat().st_mtime
        if drive_mtime is not None and drive_mtime - local_mtime > 60:
            is_update = True
        else:
            manifest.append({
                "subject_id": subject_id,
                "id": item_id,
                "name": name,
                "local_path": str(out_path.relative_to(ROOT_DIR)),
                "mimeType": mime,
                "modifiedTime": item.get("modifiedTime", ""),
                "status": "cached",
            })
            return

    if action[1] == "export":
        cmd_args = [*action, str(out_path), *extra_tail]
    else:
        cmd_args = [*action, str(out_path)]

    tag = "upd" if is_update else "dl"
    print(f"  [{tag}] {subject_id}: {out_name}", flush=True)
    proc = run_gdrive(cmd_args)
    if proc.returncode == 0 and out_path.exists():
        status = "updated" if is_update else "downloaded"
    else:
        status = "error"
        print(f"  [err] {out_name}: {proc.stderr.strip()}", flush=True)

    manifest.append({
        "subject_id": subject_id,
        "id": item_id,
        "name": name,
        "local_path": str(out_path.relative_to(ROOT_DIR)) if out_path.exists() else "",
        "mimeType": mime,
        "modifiedTime": item.get("modifiedTime", ""),
        "status": status,
    })


def traverse_folder(
    folder_id: str,
    dest_dir: Path,
    subject_id: str,
    seen_names: set[str],
    visited_folders: set[str],
    manifest: list[dict[str, Any]],
) -> None:
    """Recursively download items from a Google Drive folder."""
    if folder_id in visited_folders or folder_id in EXCLUDED_FOLDER_IDS:
        return
    visited_folders.add(folder_id)

    items = list_folder(folder_id)
    for item in items:
        download_item(item, dest_dir, subject_id, seen_names, visited_folders, manifest)


def main() -> int:
    DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
    manifest: list[dict[str, Any]] = []

    print("=== Checking Term 2 Root ===", flush=True)
    new_root_items = check_term2_root()
    if new_root_items:
        print(f"Found {len(new_root_items)} unmapped root item(s):", flush=True)
        for ri in new_root_items:
            print(f"  [ROOT NEW] {ri['name']} ({ri['mimeType']}, id={ri['id']})", flush=True)
    else:
        print("Term 2 root matches all known subjects.", flush=True)

    for subject_id, sources in SUBJECT_SOURCES.items():
        print(f"=== Syncing {subject_id} ===", flush=True)
        dest_dir = DOWNLOAD_DIR / subject_id
        seen_names: set[str] = set()
        visited_folders: set[str] = set()

        for src in sources:
            if src["type"] == "folder":
                traverse_folder(src["id"], dest_dir, subject_id, seen_names, visited_folders, manifest)
            elif src["type"] == "file":
                info = get_file_info(src["id"])
                if info:
                    download_item(info, dest_dir, subject_id, seen_names, visited_folders, manifest)

    manifest_path = DOWNLOAD_DIR / "download_manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    downloaded_items = [m for m in manifest if m["status"] == "downloaded"]
    updated_items = [m for m in manifest if m["status"] == "updated"]
    cached_count = sum(1 for m in manifest if m["status"] == "cached")
    err_count = sum(1 for m in manifest if m["status"] == "error")

    print(
        f"\nDone: {len(downloaded_items)} new, {len(updated_items)} updated, "
        f"{cached_count} cached, {err_count} errors. Manifest: {manifest_path}",
        flush=True,
    )
    if downloaded_items:
        print("\nNEW files:", flush=True)
        for m in downloaded_items:
            print(f"  + [{m['subject_id']}] {m['local_path']}", flush=True)
    if updated_items:
        print("\nUPDATED files:", flush=True)
        for m in updated_items:
            print(f"  ~ [{m['subject_id']}] {m['local_path']}", flush=True)
    return 0 if err_count == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
