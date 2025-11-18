from __future__ import annotations

import argparse
import os
from datetime import date, datetime, timedelta
from pathlib import Path

from dotenv import load_dotenv


# Load .env from the project root (team8/.env)
BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")

KODA_BASE_URL = "https://api.koda.trafiklab.se/KoDa/api/v2"


def get_realtime_api_key() -> str:
    key = os.environ.get("KODA_API_KEY")
    if not key:
        raise RuntimeError("Missing KoDa realtime API key (KODA_API_KEY).")
    return key


def iter_dates(start: date, end: date):
    d = start
    while d <= end:
        yield d
        d += timedelta(days=1)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Download KoDa realtime historical GTFS-RT data."
    )
    parser.add_argument("--operator", default="sl", help="Operator id (default: sl).")
    parser.add_argument(
        "--feed",
        default="TripUpdates",
        help="Realtime feed name (default: TripUpdates).",
    )
    parser.add_argument(
        "--start-date",
        required=True,
        help="Start date (YYYY-MM-DD, inclusive).",
    )
    parser.add_argument(
        "--end-date",
        help="End date (YYYY-MM-DD, inclusive). If omitted, only start-date is used.",
    )
    return parser.parse_args()


def parse_date(s: str) -> date:
    return datetime.strptime(s, "%Y-%m-%d").date()


def main() -> None:
    args = parse_args()
    api_key = get_realtime_api_key()

    start = parse_date(args.start_date)
    end = parse_date(args.end_date) if args.end_date else start

    script_dir = Path(__file__).resolve().parent
    data_dir = script_dir.parent
    output_root = data_dir / "raw" / "TripUpdates"

    print(f"KODA_BASE_URL: {KODA_BASE_URL}")
    print(f"Using KoDa API key from env (not printing value).")
    print(f"Output root: {output_root}")

    print("Dates to download:")
    for d in iter_dates(start, end):
        print(f"  - {d}")


if __name__ == "__main__":
    main()
