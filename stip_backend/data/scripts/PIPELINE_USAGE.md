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
python3.12 -m venv .venv

```
- Activate the virtual environment using the following command (adjust according to your OS):
```
source .venv/bin/activate
```
- Install the requirements present in requirements.txt within the scripts directory as such:

```
pip install -r requirements.txt
```
### Usage with pipeline script

To run a data pipeline between two dates, follow the below instructions:
```
python data_pipeline.py <start-date> <end-date> <week-interval>
```
Example: 
```
python stip_backend/data/scripts/data_pipeline.py 2025-01-01 2025-03-30 3 
```

This would process every third week withing the given interval


### Usage for individual scripts

#### Prepare static and real-time data

Historical static and real-time data is created on-demand when using the KoDa API, meaning you sometimes have to prepare it beforehand to save time when you want to dowload it later. <br>

To prepare data from one date to another, follow below instructions:

- Run prepare_data.py with a start and end date.

```
python stip_backend/data/scripts/prepare_data.py --start <YYYY-MM-DD> --end <YYYY-MM-DD>
```

#### Download static data

To download static data for a specific date, follow these instructions

- Navigate to the team8 directory in the virtual environment terminal you are using.
-  Run 'download_historical_static_data.py' with the date of your choice as such:
```
python stip_backend/data/scripts/download_historical_static_data.py <YYYY-MM-DD>
```

This will create a new directory tree in data/raw/static/sl_gtfs/{date}

#### Download real-time data

- To download real-time data, run 'download_rt_data.py' as such:
```
python stip_backend/data/scripts/download_historical_rt_data.py --start-date <same-date-as-static>
```
It's very IMPORTANT that you use the same date as you did with static.

#### Clean static data

To clean the newly downloaded static data, follow these instructions

- Navigate to the team8 directory in the virtual environment terminal you are using.
-  Run 'clean_data.py' as such:
```
python stip_backend/data/scripts/clean_data.py <same_date_as_downloaded>
```
This will output a csv file in data/output/bus_data_cleaned_{date}.csv

#### Compute final delays

- To add the final delay for each trip for each stop, run 'final_delay_extract.py' together with the previously computed csv file as such(example): 
```
python stip_backend/data/scripts/final_delay_extract.py <same_date_as_downloaded>
```

This will output a final CSV file with the cleaned data for all bus trips and their delays per stop. <br>

Output directory: stip_backend/data/output/bus_data_with_delays_{date}.csv

#### Perform feature selection

To perform feature selection, follow these instructions (FYI this file is hardcoded for the date: 2024-01-01)

- Navigate to the team8 directory in the virtual environment terminal you are using.
-  Run 'select_features.py' as such:
```
python stip_backend/data/scripts/select_features.py <same_date_as_downloaded>
```
This will output a csv file in data/output/bus_data_feature_selected_{date}.cs


#### Upload csv to SQLITE

When the final feature engineering has been completed a csv file with the correct columns exist, use db_interaction.py to upload it to SQLite
```
python stip_backend/data/scripts/db_interaction.py <NAME_OF_THE_CSV_CREATED_IN_THE_LAST_STEP> <DATE_USED_IN_THE_PREVIOUS_STEPS>
```
