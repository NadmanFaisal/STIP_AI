from pathlib import Path
import pandas as pd
import sqlite3
import shutil


def main() -> None:
    # Initialize base folders
    SCRIPT_DIR = Path(__file__).resolve().parent          # /stip_backend/travel_planner/scripts
    TRAVEL_PLANNER_DIR = SCRIPT_DIR.parent                # /stip_backend/travel_planner

    # GTFS base directory
    GTFS_DIR = SCRIPT_DIR / "gtfs"                        # /stip_backend/travel_planner/scripts/gtfs

    # Where the SQLite DB should be stored
    TRAVEL_PLANNER_DIR.mkdir(parents=True, exist_ok=True)
    DB_PATH = TRAVEL_PLANNER_DIR / "bus_table_information.db"

    # Print statements
    print(f"GTFS directory: {GTFS_DIR}")
    print(f"SQLite DB path: {DB_PATH}")

    # Load GTFS files (dtype=str to avoid losing leading zeros in IDs for example)
    routes = pd.read_csv(GTFS_DIR / "routes.txt", dtype=str)
    trips = pd.read_csv(GTFS_DIR / "trips.txt", dtype=str)
    stop_times = pd.read_csv(GTFS_DIR / "stop_times.txt", dtype=str)
    stops = pd.read_csv(GTFS_DIR / "stops.txt", dtype=str)

    # Ensure route_type is treated as string
    if "route_type" in routes.columns:
        routes["route_type"] = routes["route_type"].astype(str)

    # Filter to bus routes only (route_type = 700)
    bus_routes = routes[routes["route_type"] == "700"].copy()
    print(f"Number of bus routes (route_type=700): {len(bus_routes)}")

    # Join routes and trips to get route_short_name on trips
    bus_trips = trips.merge(
        bus_routes[["route_id", "route_short_name"]],
        on="route_id",
        how="inner",
    )

    # Count how many stops each trip has in stop_times
    stop_counts = stop_times.groupby("trip_id").size().reset_index(name="n_stops")

    # Attach stop count to trips
    bus_trips = bus_trips.merge(stop_counts, on="trip_id", how="inner")

    # If direction_id is missing in GTFS feed, assume 0
    if "direction_id" not in bus_trips.columns:
        bus_trips["direction_id"] = "0"

    bus_trips["n_stops"] = bus_trips["n_stops"].astype(int)

    # Select one "representative" trip per route + direction
    # strategy: choose the trip with the highest number of stops.
    bus_trips["rank"] = bus_trips.groupby(
        ["route_id", "direction_id"]
    )["n_stops"].rank(method="first", ascending=False)

    selected_trips = bus_trips[bus_trips["rank"] == 1][
        [
            "route_id",
            "route_short_name",
            "trip_id",
            "direction_id",
            "trip_headsign",
        ]
    ]

    print(f"Selected trips (one per route+direction): {len(selected_trips)}")

    # Get ordered stops for the selected trips
    ordered_stops = selected_trips.merge(
        stop_times,
        on="trip_id",
        how="inner",
    )

    # Convert stop_sequence to integer for sorting
    ordered_stops["stop_sequence"] = ordered_stops["stop_sequence"].astype(int)

    # If stop_headsign is missing fall back to trip_headsign
    if "stop_headsign" in ordered_stops.columns:
        ordered_stops["stop_headsign"] = ordered_stops["stop_headsign"].fillna(
            ordered_stops["trip_headsign"]
        )
    else:
        ordered_stops["stop_headsign"] = ordered_stops["trip_headsign"]

    # Join stop names from stops.txt
    ordered_stops = ordered_stops.merge(
        stops[["stop_id", "stop_name"]],
        on="stop_id",
        how="left",
    )

    # Sort stops in the correct order
    ordered_stops = ordered_stops.sort_values(
        by=["route_short_name", "direction_id", "stop_sequence"]
    )

    # Build final result table
    final_output = ordered_stops[
        [
            "route_short_name",  # "1", "55", "670", etc
            "route_id",          # GTFS route_id
            "direction_id",      # '0' or '1'
            "stop_headsign",     # per-stop headsign from stop_times
            "stop_sequence",     # 1,2,3,... within that direction
            "stop_id",           # GTFS stop_id
            "stop_name",         # Human-readable stop name
        ]
    ].copy()

    print(f"Total (route, direction, stop) rows: {len(final_output)}")

    # Save everything to SQLite in travel_planner
    conn = sqlite3.connect(DB_PATH)

    # Main derived table: ordered bus stops per route + direction
    final_output.to_sql("bus_stop_sequence", conn, if_exists="replace", index=False)
    # Also store the raw GTFS tables (filtered routes only for buses)
    bus_routes.to_sql("routes", conn, if_exists="replace", index=False)
    trips.to_sql("trips", conn, if_exists="replace", index=False)
    stop_times.to_sql("stop_times", conn, if_exists="replace", index=False)
    stops.to_sql("stops", conn, if_exists="replace", index=False)

    conn.close()

    print("Done!")
    print(f"Table 'bus_stop_sequence' created in {DB_PATH}")

    # Cleanup --> delete the GTFS directory after files have been extracted to DB
    if GTFS_DIR.exists() and GTFS_DIR.is_dir():
        print(f"Removing GTFS directory: {GTFS_DIR}")
        shutil.rmtree(GTFS_DIR)
        print("GTFS directory removed.")


if __name__ == "__main__":
    main()
