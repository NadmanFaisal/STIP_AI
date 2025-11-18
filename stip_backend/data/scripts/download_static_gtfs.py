"""
Script for downloading and extracting static GTFS data for a single operator (i.e. sl).

What it does:
- Reads GTFS_REGIONAL_STATIC_DATA_API_KEY from the project root .env.
- Calls the trafiklab GTFS static API for the given operator (currently hard-coded to "sl").
- Saves the downloaded ZIP file under: stip_backend/data/raw/static/{operator}_gtfs/
- Extracts the ZIP contents into the same folder and removes the ZIP file afterwards.
- Skips the download step if the ZIP file already exists.

How to run:
- From the project root or backend root (adjust path if needed):

    python stip_backend/data/scripts/download_static_gtfs.py

Notes:
- The operator is currently set to "sl" in main(). To download for another operator,
  change the value of the `operator` variable in main().
"""

# Import section
from __future__ import annotations # Delay evaluation of type hints
import os # Access to environment variables, file system and other os interfaces
import zipfile # Library module to handle zip files
from pathlib import Path # Path manipulation library
from dotenv import load_dotenv # Used to load variables from .env file
import requests # HTTP client library (GET, POST requests etc)

# Load .env from the project root (team8/.env)
# __file__ variable set to the path of current py file
# Path() --> wraps it in a path object
# resolve() --> turns it into an absolute path
# parent[3] --> sequence of parent directories 3 steps up
BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")

# Constant string with base url
GTFS_STATIC_BASE_URL = "https://opendata.samtrafiken.se/gtfs"

# Function to look up API key in .env file
def get_static_api_key() -> str:
    # Initialize variable from environment
    key = os.environ.get("GTFS_REGIONAL_STATIC_DATA_API_KEY")
    # Error handling --> no key raise RuntimeError
    if not key:
        raise RuntimeError(
            "Missing static GTFS API key "
            "(GTFS_REGIONAL_STATIC_DATA_API_KEY)."
        )
    # Return api key
    return key

# Function to download the zip file
# Params 1. operator (GTFS operator i.e västtrafik or sl)
# Params 2. api key (secret .env variable)
# Params 3. dest_zip --> path where zip will be saved
def download_static_zip(operator: str, api_key: str, dest_zip: Path) -> Path | None:
    url = f"{GTFS_STATIC_BASE_URL}/{operator}/{operator}.zip"
    params = {"key": api_key}
    print(f"Requesting static GTFS: {url} params={params}")

    # HTTP GET request to constructed url with parameters
    resp = requests.get(url, params=params, stream=True)
    # Raises a response error if status code is 4xx or 5xx
    resp.raise_for_status()

    # Validation check if response is not a zip format
    content_type = resp.headers.get("Content-Type", "")
    if "application/json" in content_type or "text" in content_type:
        print("  -> got JSON/text instead of ZIP:")
        print("     ", resp.text[:200], "...")
        # Return nothing to signal failure
        return None

    # Save the zip file if okey
    # create directory if doesnt exist (also create parent directories if not exist)
    dest_zip.parent.mkdir(parents=True, exist_ok=True)
    # Open target file in binary write mode
    with dest_zip.open("wb") as f:
        # Steam the response body in chunks of 8192 bytes
        for chunk in resp.iter_content(chunk_size=8192):
            if chunk:
                f.write(chunk)

    # Print and return destination path
    print(f"  -> saved ZIP to {dest_zip}")
    return dest_zip

# Function to extract the zip
# Param 1. path to downloaded zip
# Param 2. destination to unpack zip
def extract_zip(zip_path: Path, dest_root: Path) -> None:
    # Print and open zip archive for reading
    print(f"Extracting {zip_path} into {dest_root}")
    with zipfile.ZipFile(zip_path, "r") as zf:
        # extract all files into dest_root
        zf.extractall(dest_root)
    print("Extraction complete.")
    # Delete the zip file after extraction (if already gone, raise no error)
    zip_path.unlink(missing_ok=True)
    print(f"Removed ZIP {zip_path.name}")

# Main function
def main() -> None:
    # Initialize variables
    operator = "sl"
    # Invoke helper function to fetch API key
    api_key = get_static_api_key()

    # Directory containing the scripts /data/scripts
    script_dir = Path(__file__).resolve().parent
    # Data directory
    data_dir = script_dir.parent
    # Building destination directory
    dest_root = data_dir / "raw" / "static" / f"{operator}_gtfs"

    # Create destination root directory
    dest_root.mkdir(parents=True, exist_ok=True)
    # Build zip destination path
    zip_path = dest_root / f"{operator}_gtfs.zip"

    # If zip file already exists
    if zip_path.exists():
        print(f"{zip_path} already exists, skipping download.")
    else:
        # If doesn't exist, invoke helper function
        result = download_static_zip(operator, api_key, zip_path)
        # If it returns none, something went wrong
        if result is None:
            return

    # Invoke helper function to extract zip file
    extract_zip(zip_path, dest_root)
    # Print success
    print("Done fetching static GTFS.")

# Only run main() if this file is executed as a script
if __name__ == "__main__":
    main()
