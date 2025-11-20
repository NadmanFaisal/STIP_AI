import pandas as pd
import sqlite3
import os
import sys

DATABASE_FILE = 'db.sqlite3'
BUS_ID = 700 

def load_gtfs_to_db(directory_path: str) -> None:
    print(f"Connecting to Database: {DATABASE_FILE}")
    conn = sqlite3.connect(DATABASE_FILE)

    table_files = {
        'routes': os.path.join(directory_path, "routes.csv"),
        'trips': os.path.join(directory_path, "trips.csv"),
        'stop_times': os.path.join(directory_path, "stop_times.csv"),
        'stops': os.path.join(directory_path, "stops.csv"),
    }

    print(table_files)


    conn.close()
    print("Database connection closed.")
