import argparse
from datetime import datetime, timedelta
from dotenv import load_dotenv
import os
import requests
from pathlib import Path 

## This script is for preparing static and real time data from Trafiklabs KoDa API to be downloaded in the future.
## Since data files are created on-demand, we run this script beforehand to save time waiting.

BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")

api_key = os.environ.get("KODA_API_KEY")

operator = "sl"
feed = "TripUpdates"

# Parse command line arguments
parser = argparse.ArgumentParser(description="Prepare KoDa data for a date range.")
parser.add_argument("--start", required=True, help="Start date (YYYY-MM-DD)")
parser.add_argument("--end", required=True, help="End date (YYYY-MM-DD)")
args = parser.parse_args()

start = datetime.strptime(args.start, "%Y-%m-%d")
end = datetime.strptime(args.end, "%Y-%m-%d")

results = {} 

current = start
while current <= end:
    dateStr = current.strftime("%Y-%m-%d")

    static_url = f"https://api.koda.trafiklab.se/KoDa/api/v2/gtfs-static/{operator}"
    rt_url     = f"https://api.koda.trafiklab.se/KoDa/api/v2/gtfs-rt/{operator}/{feed}"

    static_params = {
        "date": dateStr,
        "key": api_key
    }

    rt_params = {
        "date": dateStr,
        "key": api_key
    }

    staticResponse = requests.head(static_url, params=static_params)
    rtResponse = requests.head(rt_url, params=rt_params)

    results[dateStr] = {
        "static": staticResponse.status_code,
        "rt": rtResponse.status_code
    }

    print(f"{dateStr} - static={staticResponse.status_code}, rt={rtResponse.status_code}")

    current += timedelta(days=1)

# Build summary 

ready = []
preparing = []
errors = []

for date, r in results.items():
    s = r["static"]
    rt = r["rt"]

    if s == 200 and rt == 200:
        ready.append(date)
    elif s == 202 or rt == 202:
        preparing.append(date)
    else:
        errors.append((date, s, rt))

# Print Summary
print("\n==============================")
print("           SUMMARY")
print("==============================")

print("\nREADY (both static & rt = 200):")
for d in ready:
    print("  -", d)

print("\nPREPARING (either static OR rt = 202):")
for d in preparing:
    print("  -", d)

print("\nERRORS (anything not 200/202):")
for (d, s, rt) in errors:
    print(f"  - {d}: static={s}, rt={rt}")
