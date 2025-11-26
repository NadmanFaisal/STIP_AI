"""
This script takes the .csv file with cleaned data and appended ground truth and extracts the features
we are training the model on, along with some additional data like 'date'
"""

from pathlib import Path
import pandas as pd
from datetime import datetime
import sys

BASE_DIR = Path(__file__).resolve().parent

# Check which season the processed data/day belongs to
def get_season(date_obj):
    month = date_obj.month
    if month in [12, 1, 2]:
        return 0  # winter
    elif month in [3, 4, 5]:
        return 1  # spring
    elif month in [6, 7, 8]:
        return 2  # summer
    else:
        return 3  # autumn

def build_paths_from_date(service_date):
    """
    Given a date string like '2025-01-01', construct input and output paths
    """
    data_dir = BASE_DIR.parent

    input_csv = data_dir / f"output/bus_data_with_delays_{service_date}.csv"
    output_csv = data_dir / f"output/bus_data_feature_selected_{service_date}.csv"

    return input_csv, output_csv


# Convert the csv with cleaned data and ground truth into the format that should go in the DB
def transform_csv(input_csv: str, output_csv: str, date_str: str):
    dt = datetime.strptime(date_str, "%Y-%m-%d")
    day_of_week = dt.weekday()
    season = get_season(dt)

    print(f"Loading data from: {input_csv}")
    df = pd.read_csv(input_csv)

    # Extract ground_truth (i.e. final_delay)
    df["ground_truth"] = df["final_delay"]

    # Extract hour from departure_time
    df["hour"] = df["departure_time"].str[:2].astype(int)

    # Rename direction_id to route_direction
    df = df.rename(columns={"direction_id": "route_direction"})

    # Convert route_id to numeric category for normalization
    df["route_id_num"] = df["route_id"].astype("category").cat.codes
    df["route_id_norm"] = (df["route_id_num"] - df["route_id_num"].min()) / (
        df["route_id_num"].max() - df["route_id_num"].min()
    )

    # Normalize stop_sequence
    df["stop_sequence_norm"] = (df["stop_sequence"] - df["stop_sequence"].min()) / (
        df["stop_sequence"].max() - df["stop_sequence"].min()
    )

    # Add static fields
    df["day_of_week"] = day_of_week
    df["season"] = season
    df["date"] = dt

    # Final output
    out = df[
        [
            "date",
            "route_id_norm",
            "route_type",
            "route_direction",
            "hour",
            "day_of_week",
            "stop_sequence_norm",
            "season",
            "ground_truth"
        ]
    ]

    out.to_csv(output_csv, index=False)
    print(f"Saved transformed data to {output_csv}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python transform.py YYYY-MM-DD")
        sys.exit(1)

    service_date = sys.argv[1]
    
    # Build paths from date
    input_csv, output_csv = build_paths_from_date(service_date)
    
    print(f"Input CSV: {input_csv}")
    print(f"Output CSV: {output_csv}\n")
    
    transform_csv(input_csv, output_csv, service_date)