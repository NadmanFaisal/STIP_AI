from pathlib import Path


def main() -> None:
    script_path = Path(__file__).resolve()
    print(f"Static GTFS downloader script located at: {script_path}")


if __name__ == "__main__":
    main()
