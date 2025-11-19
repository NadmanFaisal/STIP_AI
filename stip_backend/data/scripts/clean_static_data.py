import os
import sys
import pandas as pd
import numpy as np

def resolve_abs_path() -> str:
    return os.path.dirname(os.path.abspath(__file__))

def parse_date_from_arg(date) -> str:
    for arg in sys.argv[1:]:
        date += arg
    return date

def read_csv(path):
    df = pd.read_csv(path)
    print(df.to_string()) 

def convert_txt_to_csv(directory_path):
    try:
        for filename in os.listdir(directory_path):
            # For every file with .txt extensions...
            if filename.endswith(".txt"):
                old_path = os.path.join(directory_path, filename)
                # Replaces .txt with .csv extension
                new_filename = filename.replace(".txt", ".csv")
                new_path = os.path.join(directory_path, new_filename)
                os.rename(old_path, new_path)
                # Print the renamed files
                print(f"    Renamed: {old_path} -> {new_path}")
    except FileNotFoundError:
        print(f"Error: Directory not found at {directory_path}")
    except Exception as e:
        print(f"An error occurred: {e}")


def main() -> None:
    # Get the current working dir
    script_dir = resolve_abs_path()
    date = ""

    if len(sys.argv) != 2:
        print("Date arguement not provided. Pls provide in YYYY-MM-DD Format.")
        return
    
    date = parse_date_from_arg(date)
    print(date)
    # Change the relative working dir
    relative_data_path = f"../raw/static/sl_gtfs/{date}" 
    directory_path = os.path.join(script_dir, relative_data_path)
    # convert_txt_to_csv(directory_path)
    read_csv(f"{directory_path}/routes.csv")


if __name__ == "__main__":
    main()
