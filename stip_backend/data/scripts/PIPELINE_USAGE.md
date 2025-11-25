# Fetch and clean data (20 nov instructions)

## Instructions

These instructions needs to be followed in the exact order as instructed

### Requirements

To run the scripts, several requirements need to be met. Read them carefully.

#### Trafiklab

- Create a [Trafiklab account](https://developer.trafiklab.se/)
- Create a project in Trafiklab.
- Create an API key for "Kollektivtrafikens Datalabb (KoDa)"
- In the root of the project, create a .env file with a variable name "KODA_API_KEY" as such:
```
KODA_API_KEY=<your_key>
```

#### Python
- Make sure you have downloaded python version 3.13 with anaconda
- In a new terminal, navigate to stip_backend/data/scripts and create a new virtual environment as such:
```
python3 -m venv .venv

```
- Activate the virtual environment using the following command (adjust according to your OS):
```
source .venv/bin/activate
```
- Install the requirements present in requirements.txt within the scripts directory as such:

```
pip install -r requirements.txt
```


### Usage

#### Download static data

To download static data for a specific date, follow these instructions

- Navigate to the team8 directory in the virtual environment terminal you are using.
-  Run 'download_historical_static_data.py' with the date of your choice as such:
```
python stip_backend/data/scripts/download_historical_static_data.py <YYYY-MM-DD>
```

This will create a new directory tree in data/raw/static/sl_gtfs/<your_date>

#### Clean static data

To clean the newly downloaded static data, follow these instructions

- Navigate to the team8 directory in the virtual environment terminal you are using.
-  Run 'clean_data.py' as such:
```
python stip_backend/data/scripts/clean_data.py <same_date_as_downloaded>
```
This will output a csv file in data/raw/static/sl_gtfs/<date>/cleaned_bus_data_<date>.csv

#### Download real-time data

- To download real-time data, run 'download_rt_data.py' as such:
```
 python stip_backend/data/scripts/download_rt_data.py \
        --start-date <same-date-as-static>
```
It's very IMPORTANT that you use the same date as you did with static.

#### Compute final delays

- To add the final delay for each trip for each stop, run 'final_delay_extract.py' together with the previously computed csv file as such(example): 
```
python stip_backend/data/scripts/final_delay_extract.py \
    stip_backend/data/raw/static/sl_gtfs/2024-01-01/cleaned_bus_data_2024-01-01.csv \
    stip_backend/data/raw/TripUpdates/sl/TripUpdates/2024/01/01 \
    2024-01-01 \
    stip_backend/data/raw/static/sl_gtfs/2024-01-01/bus_data_with_delays_2024-01-01.csv
```

This will output a final CSV file with the cleaned data for all bus trips and their delays per stop.

#### Perform feature selection

To perform feature selection, follow these instructions (FYI this file is hardcoded for the date: 2024-01-01)

- Navigate to the team8 directory in the virtual environment terminal you are using.
-  Run 'select_features.py' as such:
```
python stip_backend/data/scripts/select_features.py
```
This will output a csv file in data/raw/static/sl_gtfs/2024-01-01/feature_selected_bus_data.csv


#### Upload csv to SQLITE

When the final feature engineering has been completed a csv file with the correct columns exist, use db_interaction.py to upload it to SQLite
```
python stip_backend/data/scripts/db_interaction.py <NAME_OF_THE_CSV_CREATED_IN_THE_LAST_STEP> <DATE_USED_IN_THE_PREVIOUS_STEPS>
```
