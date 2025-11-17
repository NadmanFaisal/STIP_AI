from datetime import datetime, timedelta
from time import sleep
from dotenv import load_dotenv
import os
import requests

load_dotenv()

api_key = os.getenv("KODA_KEY")
operator = "sl"
feed = "TripUpdates"

# Preparing a year of data

start = datetime(2024, 11, 10)
end = datetime(2025, 11, 10)

current = start
while current <= end:

    dateStr = current.strftime("%Y-%m-%d")
    
    rt_base_url = f"https://api.koda.trafiklab.se/KoDa/api/v2/gtfs-rt/{operator}/{feed}?date={dateStr}&key={api_key}"
    static_base_url = f"https://api.koda.trafiklab.se/KoDa/api/v2/gtfs-static/{operator}?date={dateStr}&key={api_key}"

    rt_params = {
        "operator" : operator,
        "feed" : feed,
        "date" : dateStr,
        "api_key" : api_key
    }

    static_params = {
        "operator" : operator,
        "date" : dateStr,
        "api_key" : api_key
    }

    staticResponse = requests.head(static_base_url, params=static_params)
    rtResponse = requests.head(rt_base_url, params=rt_params)

    print("Static Data " + dateStr, staticResponse.status_code)
    print("Real Time Data "+ dateStr, rtResponse.status_code)

    current += timedelta(days=1)


    
    