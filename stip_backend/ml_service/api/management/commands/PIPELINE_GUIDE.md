# Data Pipeline Guide

This guide explains how to run the data pipeline locally to collect and process historical bus data for training ML models.

## What the Pipeline Does

The pipeline downloads, cleans, and processes historical bus data from KoDa/Trafiklab API:

1. Downloads static bus schedule data (GTFS)
2. Downloads real-time bus tracking data
3. Cleans and processes the data
4. Calculates delays and extracts features
5. Stores processed data in PostgreSQL database
6. Calculates average historical delays per route

## Prerequisites

1. **Port-forward to Kubernetes PostgreSQL** (keep running in a separate terminal):
   ```bash
   kubectl port-forward deployment/postgres 5433:5432
   ```

2. **Set environment variables** to connect to Kubernetes database:
   ```bash
   export DB_HOST=localhost
   export DB_PORT=5433
   export DB_USER=stipadmin
   export DB_PASSWORD=<replace>
   export ML_DB_NAME=stip_ml
   ```

3. **Keys and URLs**: Make sure it's configured in your environment:
   ```bash
   export KODA_API_KEY=<key_here>
   export GTFS_KODA_REALTIME_URL="https://api.koda.trafiklab.se/KoDa/api/v2/gtfs-rt/{operator}/{feed}?date={date}&key={key}"
   export GTFS_KODA_STATIC_URL="https://api.koda.trafiklab.se/KoDa/api/v2/gtfs-static/{operator}?date={date}&key={key}"
   export GTFS_OPERATOR="sl"
   ```

## Running the Pipeline

Run from the `ml_service/` directory:

```bash
cd stip_backend/ml_service
python manage.py run_pipeline START_DATE END_DATE WEEK_INTERVAL
```

### Parameters

- `START_DATE`: Start date in format `YYYY-MM-DD`
- `END_DATE`: End date in format `YYYY-MM-DD`
- `WEEK_INTERVAL`: How many weeks to skip between data collection
  - `1` = collect every week
  - `2` = collect every other week
  - `4` = collect once per month

### Examples

```bash
# Collect data for entire year 2024, every week
python manage.py run_pipeline 2024-01-01 2024-12-31 1

# Collect data for Q1 2024, every other week
python manage.py run_pipeline 2024-01-01 2024-03-31 2

# Collect data for specific month, every week
python manage.py run_pipeline 2024-06-01 2024-06-30 1

# Collect data for one week only
python manage.py run_pipeline 2024-03-01 2024-03-07 1
```

## Pipeline Stages

The pipeline runs the following scripts in order for each date:

1. **download_historical_rt_data.py** - Downloads real-time tracking data
2. **download_historical_static_data.py** - Downloads GTFS schedule data
3. **clean_data.py** - Cleans and validates the data
4. **final_delay_extract.py** - Calculates actual delays
5. **select_features.py** - Extracts ML features
6. **db_interaction.py** - Stores data in PostgreSQL
7. **calc_avg_hist_delay.py** - Calculates average delays (runs once at the end)

## What Gets Stored

Data is stored in the `bus_data` table in the `stip_ml` database:

- Trip information (route, direction, stops)
- Scheduled vs actual arrival times
- Calculated delays
- Time-based features (hour, day of week, etc.)
- Historical average delays per route


## Smart Duplicate Handling

The pipeline automatically skips dates that already exist in the database:

```
Date 2024-03-01 already exists, skipping...
```

This allows you to:
- Resume interrupted pipelines
- Add new date ranges without reprocessing existing data
- Run the pipeline incrementally

## Temporary Files

The pipeline creates temporary folders during processing:
- `output/` - Intermediate processed files
- `raw/` - Raw downloaded data

These are **automatically deleted** after each day is processed to save disk space.

## Monitoring Progress

The pipeline outputs detailed logs:

```
Starting data pipeline for dates: 2024-01-01 - 2024-12-31...
Processing date: 2024-01-01
Processing date: 2024-01-08
Processing date: 2024-01-15
...
Pipeline completed successfully!
```

## Verification

Check how much data you've collected:

```bash
# Count total rows in database
kubectl exec -it deployment/postgres -- psql -U stipadmin -d stip_ml -c \
  "SELECT COUNT(*) FROM bus_data;"

# See date range of collected data
kubectl exec -it deployment/postgres -- psql -U stipadmin -d stip_ml -c \
  "SELECT MIN(date) as earliest, MAX(date) as latest, COUNT(DISTINCT date) as num_days FROM bus_data;"

# See data distribution by route
kubectl exec -it deployment/postgres -- psql -U stipadmin -d stip_ml -c \
  "SELECT route_short_name, COUNT(*) as trips FROM bus_data GROUP BY route_short_name ORDER BY trips DESC LIMIT 10;"
```

## After Data Collection

Once you've collected sufficient data (recommended: 6+ months), you can:

1. **Train a new model** with the updated data:
   ```bash
   python train_and_upload.py --model-name model_2025 --max-rows unlimited
   ```

2. **The model will automatically use the latest data** from the database


## Troubleshooting

**"Connection refused" to database**
- Verify port-forward is running: `kubectl port-forward deployment/postgres 5433:5432`
- Check environment variables are set correctly

**Pipeline interrupted/crashed**
- Simply rerun the same command - it will skip already-processed dates
- Check logs for specific error messages

**"Table 'bus_data' does not exist"**
- Run Django migrations first:
  ```bash
  python manage.py migrate
  ```

## Pipeline Architecture

```
Local Machine                    Kubernetes Cluster
┌──────────────┐                ┌─────────────────┐
│              │  Port-forward  │   PostgreSQL    │
│  Pipeline    ├───────────────►│   (Database)    │
│  Script      │  :5433→:5432   │                 │
│              │                └─────────────────┘
│      │       │                         │
│      ▼       │                         │
│   KoDa      │                          │
│ Trafiklab   │                          │
│    API      │                          │
│      │       │                         │
│      ▼       │                         │
│  Process &  │   Store data            │
│  Transform  ├─────────────────────────┘
│   Data      │
└──────────────┘

After collection:
┌──────────────┐                ┌─────────────────┐
│   Training   │  Read data     │   PostgreSQL    │
│   Script     ├───────────────►│   (bus_data)    │
│              │                └─────────────────┘
│      │       │
│      ▼       │
│  Trained     │
│   Models     │
└──────────────┘
```

## Files Involved

Pipeline scripts (in `api/management/commands/`):
- `run_pipeline.py` - Main orchestrator (this guide)
- `download_historical_rt_data.py` - Real-time data download
- `download_historical_static_data.py` - GTFS data download
- `clean_data.py` - Data cleaning
- `final_delay_extract.py` - Delay calculation
- `select_features.py` - Feature extraction
- `db_interaction.py` - Database insertion
- `calc_avg_hist_delay.py` - Historical averages calculation