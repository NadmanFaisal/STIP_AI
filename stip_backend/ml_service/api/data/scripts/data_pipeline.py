"""
The point of this script is combining all of the parts of the data pipeline so that it can be run with one command.

It does the following:

First:
Takes a start and an end date as argument, as well as a week interval

Then - For each date in the interval:
1. Runs download_historical_static_data.py to download the static data
2. Runs download_historical_rt_data.py to download the real-time data
3. Runs clean_data.py to join all the parts needed from the static data into once csv file
4. Runs final_delay_extract.py to derive the final delay from the real-time data for each trip featured in the static data
5. Runs select_features.py to extract only the features we want to keep for model training
6. Runs db_interaction.py to upload the feature selected data to an SQLite database
7. Deletes the downloaded data and generated output csv files and moves to the next date

Usage:
python data_pipeline.py <YYYY-MM-DD> <YYYY-MM-DD> <week-interval-integer>
Example: data_pipeline.py 2025-01-01 2025-03-30 3
This would run from start to end and jump 3 weeks between, i.e. process every third week in the given interval

"""


import shutil
import sqlite3
import sys
from datetime import date, datetime, timedelta
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

def check_date_exists(day: date):
    db_path = BASE_DIR.parent / "db.sqlite3"
    with sqlite3.connect(db_path) as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT name 
            FROM sqlite_master 
            WHERE type='table' AND name='bus_data'
        """)
        table_exists = cursor.fetchone() is not None

        if not table_exists:
            print("Table 'bus_data' does not exist.")
            return False

        cursor.execute(
            "SELECT EXISTS(SELECT 1 FROM bus_data WHERE date = ?)",
            (str(day),)
        )
        (exists,) = cursor.fetchone()

    if exists:
        print(f"Date {day} already exists, skipping...")
    return bool(exists)

def check_date_exists(day: date):
    db_path = BASE_DIR.parent / "db.sqlite3"
    with sqlite3.connect(db_path) as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT name 
            FROM sqlite_master 
            WHERE type='table' AND name='bus_data'
        """)
        table_exists = cursor.fetchone() is not None

        if not table_exists:
            print("Table 'bus_data' does not exist.")
            return False

        cursor.execute(
            "SELECT EXISTS(SELECT 1 FROM bus_data WHERE date = ?)",
            (str(day),)
        )
        (exists,) = cursor.fetchone()

    if exists:
        print(f"Date {day} already exists, skipping...")
    return bool(exists)

def run_pipeline(date: date):
    print(f"Processing date: {date}")

    scripts = [
        "download_historical_static_data.py",
        "clean_data.py",
        "final_delay_extract.py",
        "select_features.py",
        "db_interaction.py"
    ]

    # Run this script separately, since it requires a --start-date argument
    subprocess.run([sys.executable, str(BASE_DIR / "download_historical_rt_data.py"), "--start-date", str(date)], check=True)

    # The rest just use the date argument directly
    for script in scripts:
        script_path = BASE_DIR / script
        subprocess.run([sys.executable, str(script_path), str(date)], check=True)


def delete_old_data():
    parent_dir = Path(__file__).parent.parent
    folders = ["output", "raw"]

    for folder_name in folders:
        folder_path = parent_dir / folder_name
        if folder_path.exists() and folder_path.is_dir():
            shutil.rmtree(folder_path)
            print(f"Deleted folder: {folder_path}")
        else:
            print(f"Folder does not exist: {folder_path}")

def run_full_pipeline(startDateStr: str, endDateStr: str, weekInterval: int):
    print(f"Starting data pipeline for dates: {startDateStr} - {endDateStr}...")

    startDate = datetime.strptime(startDateStr, "%Y-%m-%d").date()
    endDate = datetime.strptime(endDateStr, "%Y-%m-%d").date()

    currentDate = startDate

    while currentDate <= endDate:
        days_until_sunday = 6 - currentDate.weekday()
        week_end = min(currentDate + timedelta(days=days_until_sunday), endDate)

        # Generate all dates for this week
        week = [currentDate + timedelta(days=i) for i in range((week_end - currentDate).days + 1)]

        for day in week:
            if check_date_exists(day):
                continue
            run_pipeline(day)
            delete_old_data()

        currentDate = week_end + timedelta(days=1)
        currentDate += timedelta(weeks=weekInterval - 1)
    
    subprocess.run([sys.executable, str(BASE_DIR / "calc_avg_hist_delay.py")], check=True)


if __name__ == "__main__":
    startDateStr, endDateStr = sys.argv[1], sys.argv[2]
    weekInterval = int(sys.argv[3])
    run_full_pipeline(startDateStr, endDateStr, weekInterval)