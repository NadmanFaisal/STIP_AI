from pathlib import Path

from dotenv import load_dotenv


# Resolve project root (e.g. .../team8)
BASE_DIR = Path(__file__).resolve().parents[3]  # adjust depth if needed

# Load environment variables from team8/.env
load_dotenv(BASE_DIR / ".env")

# Base URL for static GTFS data
GTFS_STATIC_BASE_URL = "https://opendata.samtrafiken.se/gtfs"


def main() -> None:
    print(f"Project root is: {BASE_DIR}")
    print(f"Static GTFS base URL: {GTFS_STATIC_BASE_URL}")


if __name__ == "__main__":
    main()
