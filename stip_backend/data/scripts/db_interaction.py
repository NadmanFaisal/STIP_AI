"""
This script takes the final feature selected CSV and uploads it to an SQLite Database file under
the table 'bus_data'. If the tables does not exist, it is created, otherwise it appends to it.
"""

from pathlib import Path
import pandas as pd
import sqlite3
import os
import sys

BASE_DIR = Path(__file__).resolve().parent

def build_paths_from_date(service_date):
    """
    Given a date string like '2025-01-01', construct CSV and database paths.
    """
    data_dir = BASE_DIR.parent
    csv_path = data_dir / f"output/bus_data_feature_selected_{service_date}.csv"
    db_path = data_dir / "db.sqlite3"
    return csv_path, db_path

def load_final_bus_csv_to_db(csv_path: str, db_path: str, date: str) -> None:
    print(f"Connecting to database: {db_path}")
    conn = sqlite3.connect(db_path)

    # Check if CSV exists
    if not os.path.exists(csv_path):
        print(f"ERROR: CSV file not found: {csv_path}")
        conn.close()
        return

    print(f"Loading CSV into DataFrame: {csv_path}")

    try:
        df = pd.read_csv(csv_path)
        print(f"Loaded {len(df):,} rows from CSV.")
    except Exception as e:
        print(f"ERROR reading CSV: {e}")
        conn.close()
        return

    # Name of the SQL table
    table_name = "bus_data"

    print(f"Writing data into SQLite table '{table_name}'...")

    try:
        df.to_sql(table_name, conn, index=False, if_exists='append')
    except Exception as e:
        print(f"ERROR writing to SQLite: {e}")
        conn.close()
        return

    print(f"Successfully wrote {len(df):,} rows to table '{table_name}'.")
    print("\nPreview of stored data:")
    print(df.head())

    conn.close()
    print("Database connection closed.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage:")
        print("  python db_interaction.py YYYY-MM-DD")
        print("Example:")
        print("  python db_interaction.py 2025-01-01")
        sys.exit(1)

    service_date = sys.argv[1]
    
    # Build paths from date
    csv_path, db_path = build_paths_from_date(service_date)
    
    print(f"Input CSV: {csv_path}")
    print(f"Database: {db_path}\n")

    load_final_bus_csv_to_db(csv_path, db_path, service_date)