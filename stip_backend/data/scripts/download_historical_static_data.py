from dotenv import load_dotenv  
import os
from pathlib import Path
import zipfile
import requests
import sys

BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")
date = "2024-01-02"

operator = f"sl"

def get_static_api_key() -> str:
    key = os.environ.get("KODA_API_KEY")
    if not key:
        raise RuntimeError(
            "Missing static GTFS API key "
            "(KODA_API_KEY)."
        )
    return key


def download_static_zip(operator: str, api_url: str, api_key: str, dest_zip: Path) -> Path | None:
    url = f"{api_url}" 
    params = {"key": api_key}
    print(f"Requesting historical static data: {url}")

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
    date = ""

    if len(sys.argv) != 2:
        print("Date arguement not provided. Pls provide in YYYY-MM-DD Format.")
        return
    for arg in sys.argv[1:]:
        date += arg
    print(date)

    api_key = get_static_api_key()
    api_url = f"https://api.koda.trafiklab.se/KoDa/api/v2/gtfs-static/{operator}?date={date}"
    print(api_url)

    script_dir = Path(__file__).resolve().parent
    data_dir = script_dir.parent
    dest_root = data_dir / "raw" / "static" / f"{operator}_gtfs/{date}/"

    dest_root.mkdir(parents=True, exist_ok=True)
    zip_path = dest_root / f"{operator}_{date}_gtfs.zip"

    if zip_path.exists():
        print(f"{zip_path} already exists, skipping download.")
    else:
        result = download_static_zip(operator, api_url, api_key, zip_path)
        if result is None:
            return

    extract_zip(zip_path, dest_root)
    print("Done fetching static historical data.")




if __name__ == "__main__":
    main()
