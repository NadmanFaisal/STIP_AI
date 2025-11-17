from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv


# Resolve project root (e.g. .../team8)
BASE_DIR = Path(__file__).resolve().parents[3]

# Load environment variables from team8/.env
load_dotenv(BASE_DIR / ".env")

# Base URL for static GTFS data
GTFS_STATIC_BASE_URL = "https://opendata.samtrafiken.se/gtfs"


def get_static_api_key() -> str:
    """
    Read the static GTFS API key from the environment.
    Environment variable name: GTFS_REGIONAL_STATIC_DATA_API_KEY
    """
    key = os.environ.get("GTFS_REGIONAL_STATIC_DATA_API_KEY")
    if not key:
        raise RuntimeError(
            "Missing static GTFS API key "
            "(GTFS_REGIONAL_STATIC_DATA_API_KEY)."
        )
    return key


def main() -> None:
    api_key = get_static_api_key()
    print("Static GTFS API key loaded successfully (not printing it for safety).")
    print(f"Project root: {BASE_DIR}")
    print(f"Base URL: {GTFS_STATIC_BASE_URL}")


if __name__ == "__main__":
    main()
