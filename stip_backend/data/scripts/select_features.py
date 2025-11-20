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
    
    # Concatonate file name to get file path
    file_path = relative_data_path + "/bus_data_with_delays_2024-01-01.csv"
    
    # Initialise a data frame for the bus_data_with_delays_2024-01-01.csv file
    df = pd.read_csv(file_path)
    
    # Create a column called delayed to serve as the ground truth for the logistic regression model
    df["delayed"] = (df["final_delay"] > 0).astype(int)

    # Naming all the unecessary columns
    drop_cols = ["trip_id", "stop_id", "service_id", "shape_id", "agency_id", 
    "trip_headsign", "route_long_name", "parent_station", "platform_code"]

    # Drop the columns containing unecessary values
    df = df.drop(columns=[column for column in drop_cols if column in df.columns])









    



if __name__ == "__main__":
    main()
    