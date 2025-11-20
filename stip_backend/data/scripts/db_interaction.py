# This file was generated with ChatGPT

import pandas as pd
import sqlite3
import os
import sys


DATABASE_FILE = 'db.sqlite3'

def load_final_bus_csv_to_db(csv_path: str, date: str) -> None:
    print(f"Connecting to database: {DATABASE_FILE}")
    conn = sqlite3.connect(DATABASE_FILE)

    # Check if CSV exists
    if not os.path.exists(csv_path):
        print(f"ERROR: CSV file not found: {csv_path}")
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
    table_name = f"final_bus_data_{date.replace('-', '_')}"

    print(f"Writing data into SQLite table '{table_name}'...")

    try:
        df.to_sql(table_name, conn, if_exists='replace', index=False)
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
    if len(sys.argv) != 3:
        print("Usage:")
        print("  python db_interaction.py <csv_path> <date>")
        print("Example:")
        print("  python db_interaction.py bus_data.csv 2024-01-01")
        sys.exit(1)

    csv_path = sys.argv[1]
    date = sys.argv[2]

    load_final_bus_csv_to_db(csv_path, date)