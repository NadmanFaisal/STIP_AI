import os
import sys
import pandas as pd
import numpy as np
from clean_data import resolve_abs_path, parse_date_from_arg, read_csv 


def main() -> None: 
    script_dir = resolve_abs_path()
    date = ""

    if len(sys.argv) != 2:
        print("Date arguement not provided. Pls provide in YYYY-MM-DD Format.")
        return
    
    date = parse_date_from_arg(date)
    print(date)

    relative_data_path = f"../raw/static/sl_gtfs/{date}" 

    file_path = relative_data_path + "/bus_data_with_delays_2024-01-01.csv"
    
    print(file_path)

    df = pd.read_csv(file_path)
    
    df["ground_truth"] = (df["final_delay"] > 0).astype(int)

    drop_cols = ["trip_id", "stop_id", "service_id", "shape_id", "agency_id", 
    "trip_headsign", "route_long_name", "parent_station"]
    
    df = df.drop(columns=[c for c in drop_cols if c in df.columns])

    df.drop(columns=[column for column in drop_cols if column in df.columns])









    



if __name__ == "__main__":
    main()
    