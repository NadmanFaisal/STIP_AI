import sqlite3
import sys
import time
from pathlib import Path

DB_DIR = Path(__file__).parent.parent
DB_PATH = DB_DIR / "db.sqlite3"

def update_hist_avg_delay(db_path):
    start_time = time.time()  # start timer

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    # Add column if it doesn't exist
    try:
        cursor.execute("ALTER TABLE bus_data ADD COLUMN hist_avg_delay REAL;")
        conn.commit()
    except sqlite3.OperationalError:
        pass

    print("Calculating historical averages...")

    # Create temporary table with averages
    cursor.execute("""
        CREATE TEMP TABLE avg_delays AS
        SELECT route_id, route_direction, AVG(ground_truth) AS avg_delay
        FROM bus_data
        GROUP BY route_id, route_direction
    """)

    # Update the main table using the temp table
    cursor.execute("""
        UPDATE bus_data
        SET hist_avg_delay = (
            SELECT avg_delay
            FROM avg_delays
            WHERE avg_delays.route_id = bus_data.route_id
              AND avg_delays.route_direction = bus_data.route_direction
        )
    """)

    conn.commit()
    conn.close()

    elapsed = time.time() - start_time  # end timer
    print(f"Calculation took {elapsed:.2f} seconds.")

if __name__ == "__main__":
    update_hist_avg_delay(DB_PATH)
