import pandas as pd
import sqlite3
import os
import sys

DATABASE_FILE = 'db.sqlite3'
BUS_ID = 700 

def load_gtfs_to_db(directory_path: str, date: str) -> None:
    print(f"Connecting to Database: {DATABASE_FILE}")
    conn = sqlite3.connect(DATABASE_FILE)

    table_files = {
        'routes': os.path.join(directory_path, "routes.csv"),
        'trips': os.path.join(directory_path, "trips.csv"),
        'stop_times': os.path.join(directory_path, "stop_times.csv"),
        'stops': os.path.join(directory_path, "stops.csv"),
    }

    print("Loading Raw CSVs into DB Tables")
    for table_name, file_path in table_files.items():
        try:
            df = pd.read_csv(file_path)
            df.to_sql(table_name, conn, if_exists='replace', index=False)
            print(f"    - Loaded '{table_name}' ({len(df):,} rows).")
        except FileNotFoundError:
            print(f"    - ERROR: File not found at {file_path}. Skipping.")
        except Exception as e:
            print(f"    - ERROR loading {table_name}: {e}")


    # SQL Query generated using Gemini
    sql_query = f"""
    SELECT
        T.trip_id, T.route_id, T.service_id, T.direction_id,
        R.route_short_name, R.route_long_name, R.route_type, 
        ST.stop_id, ST.arrival_time, ST.departure_time, ST.stop_sequence,
        S.stop_lat, S.stop_lon
    FROM
        trips AS T
    INNER JOIN
        routes AS R ON T.route_id = R.route_id
    INNER JOIN
        stop_times AS ST ON T.trip_id = ST.trip_id
    INNER JOIN
        stops AS S ON ST.stop_id = S.stop_id
    WHERE
        R.route_type = {BUS_ID};
    """

    print("Executing SQL Join and Filtering (Bus Data)")
    
    try:
        final_bus_df = pd.read_sql(sql_query, conn)
    except Exception as e:
        print(f"ERROR executing SQL query: {e}")
        conn.close()
        return

    processed_table_name = f"processed_bus_data_{date.replace('-', '_')}"
    final_bus_df.to_sql(processed_table_name, conn, if_exists='replace', index=False)
    
    print(f"Final Output")
    print(f"Processed bus data saved to table: 'processed_bus_data' ({len(final_bus_df):,} rows).")
    print(final_bus_df.head())


    conn.close()
    print("Database connection closed.")
