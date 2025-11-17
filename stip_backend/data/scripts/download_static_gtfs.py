from __future__ import annotations

import os
import zipfile
from pathlib import Path
from dotenv import load_dotenv

import requests

# Load .env from the project root (team8/.env)
BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")

GTFS_STATIC_BASE_URL = "https://opendata.samtrafiken.se/gtfs"


def get_static_api_key() -> str:
    key = os.environ.get("GTFS_REGIONAL_STATIC_DATA_API_KEY")
    if not key:
        raise RuntimeError(
            "Missing static GTFS API key "
            "(GTFS_REGIONAL_STATIC_DATA_API_KEY)."
        )
    return key


def download_static_zip(operator: str, api_key: str, dest_zip: Path) -> Path | None:
    url = f"{GTFS_STATIC_BASE_URL}/{operator}/{operator}.zip"
    params = {"key": api_key}
    print(f"Requesting static GTFS: {url} params={params}")

    resp = requests.get(url, params=params, stream=True)
    resp.raise_for_status()

    content_type = resp.headers.get("Content-Type", "")
    if "application/json" in content_type or "text" in content_type:
        print("  -> got JSON/text instead of ZIP:")
        print("     ", resp.text[:200], "...")
        return None

    dest_zip.parent.mkdir(parents=True, exist_ok=True)
    with dest_zip.open("wb") as f:
        for chunk in resp.iter_content(chunk_size=8192):
            if chunk:
                f.write(chunk)

    print(f"  -> saved ZIP to {dest_zip}")
    return dest_zip


def extract_zip(zip_path: Path, dest_root: Path) -> None:
    print(f"Extracting {zip_path} into {dest_root}")
    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(dest_root)
    print("Extraction complete.")
    zip_path.unlink(missing_ok=True)
    print(f"Removed ZIP {zip_path.name}")


def main() -> None:
    operator = "sl"
    api_key = get_static_api_key()

    # this file: stip_backend/data/scripts/download_static_gtfs.py
    script_dir = Path(__file__).resolve().parent   # .../data/scripts
    data_dir = script_dir.parent                   # .../data
    dest_root = data_dir / "raw" / "static" / f"{operator}_gtfs"

    dest_root.mkdir(parents=True, exist_ok=True)
    zip_path = dest_root / f"{operator}_gtfs.zip"

    if zip_path.exists():
        print(f"{zip_path} already exists, skipping download.")
    else:
        result = download_static_zip(operator, api_key, zip_path)
        if result is None:
            return

    extract_zip(zip_path, dest_root)
    print("Done fetching static GTFS.")


if __name__ == "__main__":
    main()
