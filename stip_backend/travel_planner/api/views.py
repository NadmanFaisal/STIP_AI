"""
View Configuration:

A view is a python function (or class) that:
1. Receives the HTTP request
2. Does some logic:
    * Calls ResRobot API
    * Reads/writes to the database
    * processes data
3. Returns a response

"""

import requests # to make HTTP calls
import os # to read environment variables
from django.shortcuts import render
from django.http import JsonResponse # to return JSON back to client
from django.views.decorators.http import require_GET # ensure this view only accepts GET requests
from dotenv import load_dotenv # Load env file and read API key
from pathlib import Path # Path manipulation library

# Load .env from the project root (team8/.env)
# __file__ variable set to the path of current py file
# Path() --> wraps it in a path object
# resolve() --> turns it into an absolute path
# parent[3] --> sequence of parent directories 3 steps up
BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")

# Initialize base url for ResRobot API
RESROBOT_STOP_SEARCH_URL = "https://api.resrobot.se/v2.1/location.name"
RESROBOT_TRIP_SEARCH_URL = "https://api.resrobot.se/v2.1/trip"

# Function to get API KEY
def get_api_key():
    # Initialize API key from env file
    key = os.getenv("RESROBOT_API_KEY")

    # Error handling if key not found
    if not key:
        raise RuntimeError("RESROBOT_API_KEY not set")
    return key

# Helper function to convert ISO duration to total minutes in int
# From PT11M/PT1H5M into total minutes as integer
def duration_iso_to_minutes(iso: str) -> int | None:
    # If no ISO found, return none
    if not iso or not iso.startswith("PT"):
        return None

    minutes = 0
    number = ""

    # Slice and skip 2 first characters (PT)
    # Example --> iso = "PT1H5M"
    for char in iso[2:]:
        if char.isdigit():
            number += char
        else:
            if not number:
                continue
            value = int(number)
            if char == "H":
                minutes += value * 60
            elif char == "M":
                minutes += value
            number = ""

    return minutes or None

# /api/travel-planner/stops/search/
@require_GET
def stop_search(request):
    """
    GET request for stop search
    Example: GET /api/travel-planner/stops/search/?q=Göteborg
    :param request: Stop location
    :return: JSON response from ResRobot API
    """
    # Get query string parameters ?q=...
    query = request.GET.get("q", "").strip()
    if not query:
        # Return bad request status message
        return JsonResponse({"error": "Missing query parameters"}, status=400)

    # Build ResRobot URL query parameters
    params = {
        "input": query,
        "format": "json",
        "accessId": get_api_key(),
    }

    try:
        # GET request with base url and parameters
        response = requests.get(RESROBOT_STOP_SEARCH_URL, params=params, timeout=5)
    except requests.RequestException as e:
        return JsonResponse(
            # Return bad gateway status message
            {"error": "Failed to reach ResRobot API", "details": str(e)},
            status=502,
        )

    # If response was NOT successful (200)
    if response.status_code != 200:
        return JsonResponse( {
            "error": "ResRobot API returned an error",
            "status_code": response.status_code,
            "body": response.text,
        },
        status=502,
    )

    # Return raw FULL JSON response from successful API GET request
    data = response.json()

    # Parse and select JSON data to return
    # Initialize list of full JSON data
    full_data_list = data.get("stopLocationOrCoordLocation", [])

    # Initialize empty list to store parsed information
    stops = []

    # Loop over all items in full_data_list
    for item in full_data_list:
        # Read only "StopLocation"
        stop = item.get("StopLocation")
        if not stop:
            continue
        # Append extId and name for each stop
        stops.append(
            {
                "extId": stop.get("extId"),
                "name": stop.get("name"),
            }
        )

    # Return every stop in stops
    return JsonResponse({"stops": stops})

# /api/travel-planner/trips/search/
@require_GET
def trip_search(request):

    """
    GET request for trip search
    Example: GET /api/travel-planner/trips/search/?originId=740000002&destId=740015578
    :param request: Trip (origin and destination)
    :return: JSON response from ResRobot API
    """
    # Initialize and extract query parameters (origin id and destination id)
    origin_id = request.GET.get("originId")
    dest_id = request.GET.get("destId")

    if not origin_id or not dest_id:
        # Return bad request status message
        return JsonResponse(
            {"error": "Missing query parameters"},
            status=400)

    # Build ResRobot URL query parameters
    params = {
        "format": "json",
        "originId": origin_id,
        "destId": dest_id,
        "passlist": "true",
        "showPassingPoints": "true",
        "accessId": get_api_key(),
    }

    try:
        # GET request with base url and parameters
        response = requests.get(RESROBOT_TRIP_SEARCH_URL, params=params, timeout=5)
    # Return bad gateway status message
    except request.RequestException as e:
        return JsonResponse(
            # Return bad gateway status message
            {"error": "Failed to reach ResRobot API", "details": str(e)},
            status=502,
        )

    # If response was NOT successful (200)
    if response.status_code != 200:
        return JsonResponse(
            {
                "error": "ResRobot API returned an error",
                "status_code": response.status_code,
                "body": response.text,
            },
            status=502,
        )

    # Return JSON response from ResRobot API
    # Extract raw data
    data = response.json()

    # Parse and simplify the trips
    raw_trips = data.get("Trip", [])
    # Initialize trips as an empty list of dictionaries
    trips: list[dict] = []

    # Loop over every trip and extracts values
    for raw_trip in raw_trips:
        # Initialize and fetch the value for the key "Origin" and "Destination"
        origin = raw_trip.get("Origin", {}) or {}
        destination = raw_trip.get("Destination", {}) or {}

        # Initialize and fetch the values for the key "duration" or "rtDuration"
        duration_iso = raw_trip.get("duration") or raw_trip.get("rtDuration")
        # Initialize and convert to minutes in int
        duration_minutes = duration_iso_to_minutes(duration_iso)

        # Initialize and fetch a list of all journeys (leg)
        journeys = raw_trip.get("LegList", {}).get("Leg", [])
        # Check if it is a dict --> if so, turn into list of dictionaries for easier looping
        if isinstance(journeys, dict):
            journeys = [journeys]

        # Pick the first vehicle journey (JNY) as the "main line" for this trip
        # And skip all that is walk (WALK)
        main_journey = None
        for journey in journeys:
            if journey.get("type") == "JNY":
                main_journey = journey
                break

        num_stops = None
        line_name = None
        line_id = None

        if main_journey:
            # Count stops on this journey
            stops_data = main_journey.get("Stops", {}).get("Stop")
            if isinstance(stops_data, dict):
                stops_data = [stops_data]
            if isinstance(stops_data, list):
                num_stops = len(stops_data)

            # Extract line info from Product
            products = main_journey.get("Product") or []
            if isinstance(products, dict):
                products = [products]

            if products:
                p0 = products[0]
                # Frontend line label
                line_name = (
                        p0.get("displayNumber")
                        or p0.get("name")
                        or p0.get("line")
                )
                # Backend line id for ML joins
                line_id = p0.get("lineId") or p0.get("num")

        # Append all information to each trip in a dictionary
        trips.append(
            {
                # Frontend fields
                "originName": origin.get("name"),
                "destinationName": destination.get("name"),
                "totalDuration": duration_iso,
                "totalDurationMinutes": duration_minutes,
                "numStops": num_stops,
                "lineName": line_name,

                # Backend/ML fields
                "lineId": line_id,

                # Time and Date fields
                "originTime": origin.get("time"),
                "originDate": origin.get("date"),
                "destinationTime": destination.get("time"),
                "destinationDate": destination.get("date"),
            }
        )
    # Return every trip in trips as a list of dictionaries
    return JsonResponse({"trips": trips})
