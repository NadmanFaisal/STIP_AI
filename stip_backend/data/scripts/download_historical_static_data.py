from dotenv import load_dotenv  
import os
from pathlib import Path
BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")
date = "2024-01-01"

operator = f"sl"

def get_static_api_key() -> str:
    key = os.environ.get("KODA_API_KEY")
    if not key:
        raise RuntimeError(
            "Missing static GTFS API key "
            "(KODA_API_KEY)."
        )
    # Return api key
    return key

def main() -> None:
    api_key = get_static_api_key()
    api_url = f"https://api.koda.trafiklab.se/KoDa/api/v2/gtfs-static/{operator}?date={date}&key={api_key}"
    print(api_url)

    script_dir = Path(__file__).resolve().parent
    data_dir = script_dir.parent
    dest_root = data_dir / "raw" / "static" / f"{operator}_gtfs/{date}/"

    dest_root.mkdir(parents=True, exist_ok=True)
    zip_path = dest_root / f"{operator}_{date}_gtfs.zip"

    if zip_path.exists():
        print(f"{zip_path} already exists, skipping download.")
    else:
        result = download_static_zip(operator, api_key, zip_path)
        if result is None:
            return

    print("Done fetching static GTFS.")



if __name__ == "__main__":
    main()
