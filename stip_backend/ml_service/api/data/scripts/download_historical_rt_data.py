"""
Script for downloading real-time GTFS-RT data (TripUpdates) from KoDa.

What it does:
- Reads KODA_API_KEY from the project root .env.
- Calls the KoDa GTFS-RT API for a given operator and feed (default: operator "sl", feed "TripUpdates").
- Supports a date range via command-line flags: --start-date and --end-date.
- Polls the API while archives are being generated (handles HTTP 202 responses).
- Downloads the archive (7z or ZIP) to stip_backend/data/raw/TripUpdates/
- Detects the archive format, extracts .pb files, and removes the archive file.
- Skips a day if .pb files for that date already exist, to avoid re-downloading.

How to run:
- Single day:

    python stip_backend/ml_service/api/data/scripts/download_rt_data.py \
        --start-date 2024-01-01

- Date range:

    python stip_backend/ml_service/api/data/scripts/download_rt_data.py \
        --start-date 2024-01-01 \
        --end-date 2024-01-07
"""

# Import section
from __future__ import annotations  # Delay evaluation of type hints
import argparse  # Parse command line arguments
import os  # Access to environment variables, file system and other OS interfaces
import time  # Sleep between polling attempts
import zipfile  # Handle zip archives
from datetime import date, datetime, timedelta  # Work with dates and timedeltas
from pathlib import Path  # Path manipulation library
from typing import Optional  # Optional type hint for "maybe None"
from dotenv import load_dotenv  # Used to load variables from .env file

import py7zr  # Library for reading 7z archives
import requests  # HTTP client library (GET, POST requests etc)

# Load .env from the project root (team8/.env)
# __file__  -> path to this file (download_rt_data.py)
# resolve() -> absolute path
# parents[3] -> go 3 levels up: .../team8/stip_backend/data/scripts -> .../team8
BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")

# Constant base URL for KoDa realtime API
KODA_BASE_URL = "https://api.koda.trafiklab.se/KoDa/api/v2"

# Max number of times to poll the KoDa API when an archive is being prepared
MAX_POLLS = 10

# Seconds to wait between polling attempts
POLL_SLEEP_SECONDS = 30

# Magic signatures for archive type detection
# First bytes of a 7z file
SEVEN_Z_SIG = b"7z\xbc\xaf\x27\x1c"
# First bytes of a ZIP file
ZIP_SIG = b"PK\x03\x04"


# Helper function to look up realtime API key in .env file
def get_realtime_api_key() -> str:
    # Read environment variable KODA_API_KEY
    key = os.environ.get("KODA_API_KEY")
    # If missing, raise a clear error
    if not key:
        raise RuntimeError("Missing KoDa realtime API key (KODA_API_KEY).")
    # Return API key
    return key


# Helper generator to iterate all dates between start and end
def iter_dates(start: date, end: date):
    # Start from start date
    d = start
    # Loop until we reach end date
    while d <= end:
        # Yield current date
        yield d
        # Move one day forward
        d += timedelta(days=1)


# Helper function to guess archive format based on first bytes of file
# Returns "7z", "zip" or None if unknown
def sniff_format(path: Path) -> Optional[str]:
    # Open file in binary mode
    with path.open("rb") as f:
        sig = f.read(6)
    # Check if bytes start with known 7z signature
    if sig.startswith(SEVEN_Z_SIG):
        return "7z"
    # Check if bytes start with zip signature
    if sig.startswith(ZIP_SIG):
        return "zip"
    # If neither, return None
    return None


# Function to extract an archive (7z or ZIP) into destination directory
def extract_archive(archive_path: Path, dest_root: Path) -> None:
    # Detect archive format by reading first bytes
    fmt = sniff_format(archive_path)
    print(f"  Detected archive format: {fmt or 'UNKNOWN'}")

    # If it is a 7z archive
    if fmt == "7z":
        try:
            # Open 7z archive for reading
            with py7zr.SevenZipFile(archive_path, mode="r") as zf:
                # Extract all contents into dest_root
                zf.extractall(path=dest_root)
        except py7zr.Bad7zFile as e:
            # Handle corrupted 7z file gracefully
            print("  !! Bad 7z file, skipping:", e)
            return

    # If it is a Zip archive
    elif fmt == "zip":
        try:
            # Open ZIP archive for reading
            with zipfile.ZipFile(archive_path, "r") as zf:
                # Extract all contents into dest_root
                zf.extractall(path=dest_root)
        except zipfile.BadZipFile as e:
            # Handle corrupted ZIP file gracefully
            print("  !! Bad ZIP file, skipping:", e)
            return

    # If format could not be detected
    else:
        print("  !! Unknown archive format, probably an error page.")
        return

    # If extraction succeeded
    print(f"  Extracted into {dest_root}")
    # Remove the archive file (ignore if already gone)
    archive_path.unlink(missing_ok=True)
    print(f"  Removed {archive_path.name}")


# Helper function that polls the KoDa API until the archive is ready and then downloads it
# Returns the path to the downloaded archive or None on failure
def download_archive_with_poll(url: str, params: dict, out_path: Path) -> Optional[Path]:
    # Make up to MAX_POLLS attempts
    for attempt in range(1, MAX_POLLS + 1):
        print(f"  Request {attempt}: {url} params={params}")
        # Send GET request with streaming enabled
        resp = requests.get(url, params=params, stream=True)

        # HTTP 202 means "Accepted but not ready yet" -> archive is being created
        if resp.status_code == 202:
            print("    -> archive is still being created, waiting...")
            # Wait before polling again
            time.sleep(POLL_SLEEP_SECONDS)
            continue

        # For any other status, raise if not 2xx
        resp.raise_for_status()

        # Look at Content-Type header to check if we really got a binary archive
        content_type = resp.headers.get("Content-Type", "")
        # If response looks like JSON or text, it's likely an error or info message
        if "application/json" in content_type or "text" in content_type:
            print("    -> got JSON/text instead of archive:")
            print("       ", resp.text[:200], "...")
            # Return None to signal failure
            return None

        # Ensure parent directories exist for output file
        out_path.parent.mkdir(parents=True, exist_ok=True)
        # Save content in chunks to file
        with out_path.open("wb") as f:
            for chunk in resp.iter_content(chunk_size=8192):
                if chunk:
                    f.write(chunk)

        print(f"    -> saved archive to {out_path}")
        # Return path to downloaded archive
        return out_path

    # If we exit loop, we never got the archive ready
    print("    -> gave up waiting for archive to be created")
    return None


# Helper to check if there are already .pb files for a given date
# Used so we don't download data twice
def day_has_pb_files(output_root: Path, d: date) -> bool:
    # Pattern matches filenames containing the date in ISO format and ending with .pb
    # Example: *2025-11-01T*.pb
    pattern = f"*{d.strftime('%Y-%m-%d')}T*.pb"
    # Recursively search under output_root for any matching file
    return any(output_root.rglob(pattern))


# Function to download realtime data for a single date and extract the archive
def download_realtime_for_date(
    operator: str,
    feed: str,
    api_key: str,
    d: date,
    output_root: Path,
) -> None:
    print(f"\n=== Realtime {operator}/{feed} {d} ===")

    # If .pb files for this day already exist, skip download
    if day_has_pb_files(output_root, d):
        print("  -> .pb files for this day already exist, skipping download")
        return

    # Convert date to 'YYYY-MM-DD' string
    date_str = d.strftime("%Y-%m-%d")
    # Build URL for KoDa GTFS-RT endpoint
    url = f"{KODA_BASE_URL}/gtfs-rt/{operator}/{feed}"
    # Query parameters: date and API key
    params = {"date": date_str, "key": api_key}
    # Temporary archive file path (binary data)
    archive_path = output_root / f"{operator}-{feed}-{date_str}.bin"

    # Download archive (with polling if necessary)
    result = download_archive_with_poll(url, params, archive_path)
    # If download failed, abort
    if result is None:
        return

    # Extract the downloaded archive (7z or ZIP) into output_root
    extract_archive(result, output_root)


# Function to download realtime data for a date range (inclusive)
def download_realtime_range(
    operator: str,
    feed: str,
    api_key: str,
    start: date,
    end: date,
    output_root: Path,
) -> None:
    # Iterate over all days in range
    for d in iter_dates(start, end):
        download_realtime_for_date(operator, feed, api_key, d, output_root)
    print("\nDone fetching realtime archives.")


# Helper to define and parse command line arguments
def parse_args() -> argparse.Namespace:
    # Create argument parser with description
    parser = argparse.ArgumentParser(
        description="Download KoDa realtime historical GTFS-RT data."
    )
    # Operator id - default 'sl'
    parser.add_argument("--operator", default="sl", help="Operator id (default: sl).")
    # Realtime feed name (e.g. 'TripUpdates'), default 'TripUpdates'
    parser.add_argument(
        "--feed",
        default="TripUpdates",
        help="Realtime feed name (default: TripUpdates).",
    )
    # Required start date
    parser.add_argument(
        "--start-date",
        required=True,
        help="Start date (YYYY-MM-DD, inclusive).",
    )
    # end date
    parser.add_argument(
        "--end-date",
        help="End date (YYYY-MM-DD, inclusive). If omitted, only start-date is used.",
    )
    # Parse and return arguments
    return parser.parse_args()


# Helper to convert date string (YYYY-MM-DD) into date object
def parse_date(s: str) -> date:
    return datetime.strptime(s, "%Y-%m-%d").date()


# Main function that wires everything together
def main() -> None:
    # Parse CLI arguments
    args = parse_args()
    # Fetch KoDa realtime API key from environment
    api_key = get_realtime_api_key()

    # Parse start and end dates
    start = parse_date(args.start_date)
    # If end-date not given, use start date (single day)
    end = parse_date(args.end_date) if args.end_date else start

    # Directory containing this script: /data/scripts
    script_dir = Path(__file__).resolve().parent   # /data/scripts
    # Data directory: one level up: .../data
    data_dir = script_dir.parent                   # /data
    # Root directory for realtime TripUpdates archives and extracted .pb files
    output_root = data_dir / "raw" / "TripUpdates" # /data/raw/TripUpdates

    # Create output directory (and parents) if it doesn't exist
    output_root.mkdir(parents=True, exist_ok=True)

    # Download realtime archives for the requested date range and extract them
    download_realtime_range(
        operator=args.operator,
        feed=args.feed,
        api_key=api_key,
        start=start,
        end=end,
        output_root=output_root,
    )


# Only run main() if this file is executed as a script (not imported)
if __name__ == "__main__":
    main()
