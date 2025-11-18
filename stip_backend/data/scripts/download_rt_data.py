from __future__ import annotations

import argparse
import os
import time
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
import requests


# Load .env from the project root (team8/.env)
BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")

KODA_BASE_URL = "https://api.koda.trafiklab.se/KoDa/api/v2"
MAX_POLLS = 10
POLL_SLEEP_SECONDS = 30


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


def download_archive_with_poll(url: str, params: dict, out_path: Path) -> Optional[Path]:
    for attempt in range(1, MAX_POLLS + 1):
        print(f"  Request {attempt}: {url} params={params}")
        resp = requests.get(url, params=params, stream=True)

        if resp.status_code == 202:
            print("    -> archive is still being created, waiting...")
            time.sleep(POLL_SLEEP_SECONDS)
            continue

        resp.raise_for_status()

        content_type = resp.headers.get("Content-Type", "")
        if "application/json" in content_type or "text" in content_type:
            print("    -> got JSON/text instead of archive:")
            print("       ", resp.text[:200], "...")
            return None

        out_path.parent.mkdir(parents=True, exist_ok=True)
        with out_path.open("wb") as f:
            for chunk in resp.iter_content(chunk_size=8192):
                if chunk:
                    f.write(chunk)

        print(f"    -> saved archive to {out_path}")
        return out_path

    print("    -> gave up waiting for archive to be created")
    return None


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
    output_root.mkdir(parents=True, exist_ok=True)

    print(f"KODA_BASE_URL: {KODA_BASE_URL}")
    print(f"Output root: {output_root}")

    for d in iter_dates(start, end):
        date_str = d.strftime("%Y-%m-%d")
        url = f"{KODA_BASE_URL}/gtfs-rt/{args.operator}/{args.feed}"
        params = {"date": date_str, "key": api_key}
        archive_path = output_root / f"{args.operator}-{args.feed}-{date_str}.bin"
        print(f"\n=== Downloading {args.operator}/{args.feed} for {date_str} ===")
        download_archive_with_poll(url, params, archive_path)


if __name__ == "__main__":
    main()
