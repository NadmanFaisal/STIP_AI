import os
import sys

def main() -> None:
    # Get the current working dir
    script_dir = os.path.dirname(os.path.abspath(__file__))
    # Change the relative working dir
    relative_data_path = "../raw/static/sl_gtfs" 
    directory_path = os.path.join(script_dir, relative_data_path)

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


if __name__ == "__main__":
    main()
