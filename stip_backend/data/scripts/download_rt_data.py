from __future__ import annotations

import argparse
from datetime import date, datetime
from pathlib import Path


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
    start = parse_date(args.start_date)
    end = parse_date(args.end_date) if args.end_date else start

    print(f"Operator: {args.operator}")
    print(f"Feed: {args.feed}")
    print(f"Date range: {start} -> {end}")

    script_dir = Path(__file__).resolve().parent
    data_dir = script_dir.parent
    output_root = data_dir / "raw" / "TripUpdates"
    print(f"Output root: {output_root}")


if __name__ == "__main__":
    main()
