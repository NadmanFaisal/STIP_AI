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


def fetch_stops_by_name(query: str) -> list[dict]:
    """
    Call ResRobot and return a simple list of stops

    """

    # Build ResRobot URL query parameters
    params = {
        "input": query,
        "format": "json",
        "accessId": get_api_key(),
    }

    # GET request with base url and parameters
    response = requests.get(RESROBOT_STOP_SEARCH_URL, params=params, timeout=5)
    # raise exception if status code is not 200
    response.raise_for_status()

    # Raw JSON response
    data = response.json()
    full_data_list = data.get("stopLocationOrCoordLocation", [])

    # Initialize empty stop list of dictionaries
    stops: list[dict] = []

    # Loop over each item in the full list
    for item in full_data_list:
        # Read only "StopLocation"
        stop = item.get("StopLocation")
        if not stop:
            continue

        # Append "extId" and "name"
        stops.append(
            {
                "extId": stop.get("extId"),
                "name": stop.get("name"),
            }
        )

    return stops


def find_best_stop(query: str) -> dict | None:
    """
    Pick the best matching stop for the input naem, or None if none was found.
    1. Try exact name match
    2. Fallback: first result
    """

    stops = fetch_stops_by_name(query)
    if not stops:
        return None

    q_lower = query.lower()

    # Loop over each stop and try to find exact match
    for stop in stops:
        name = (stop.get("name") or "").lower()
        if name == q_lower:
            return stop

    # Pick the first result (fallback)
    return stops[0]


def get_trips_for_ids(origin_id: str, dest_id: str) -> list[dict]:
    """
    Call ResRobot trip API for given origin/dest extIds and return simplified trips.
    """

    # Build ResRobot URL query parameters
    params = {
        "format": "json",
        "originId": origin_id,
        "destId": dest_id,
        "passlist": "true",
        "showPassingPoints": "true",
        "accessId": get_api_key(),
    }

    # GET request with base url and parameters
    response = requests.get(RESROBOT_TRIP_SEARCH_URL, params=params, timeout=5)
    # Raise exception if status code is not 200
    response.raise_for_status()

    # Raw  JSON response
    data = response.json()

    # Get list of raw trips
    raw_trips = data.get("Trip", [])
    # Initialize empty list of trip dictionaries
    trips: list[dict] = []

    # Loop over every trip and extract values
    for raw_trip in raw_trips:
        # Initialize and fetch the value for the key "Origin" and "Destination"
        origin = raw_trip.get("Origin", {}) or {}
        destination = raw_trip.get("Destination", {}) or {}

        # Initialize and fetch the values for the key "duration" or "rtDuration"
        duration_iso = raw_trip.get("duration") or raw_trip.get("rtDuration")
        # Initialize and convert to minutes in int
        duration_minutes = duration_iso_to_minutes(duration_iso)

        # Initialize and fetch a list of all journeys (legs)
        journeys = raw_trip.get("LegList", {}).get("Leg", [])
        # If it is a single dict, wrap it in a list for easier looping
        if isinstance(journeys, dict):
            journeys = [journeys]

        # Pick the first vehicle journey (JNY) as the "main line" for this trip
        # And skip all that is walking (WALK)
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
                line_name = (
                # Frontend line label
                    p0.get("displayNumber")
                    or p0.get("name")
                    or p0.get("line")
                )
                # Backend line id for ML joins
                line_id = p0.get("lineId") or p0.get("num")

        # Append all information to each trip in a dictionary
        trips.append(
            {
                "originName": origin.get("name"),
                "destinationName": destination.get("name"),
                "totalDuration": duration_iso,
                "totalDurationMinutes": duration_minutes,
                "numStops": num_stops,
                "lineName": line_name,
                "lineId": line_id,
                "originTime": origin.get("time"),
                "originDate": origin.get("date"),
                "destinationTime": destination.get("time"),
                "destinationDate": destination.get("date"),
            }
        )

    return trips



# /api/travel-planner/stops/search/
@require_GET
def stop_search(request):
    # Get query string parameters ?q=...
    query = request.GET.get("q", "").strip()
    if not query:
        # Return bad request status message
        return JsonResponse({"error": "Missing query parameters"}, status=400)

    try:
        # Invoke helper function
        stops = fetch_stops_by_name(query)
    except requests.RequestException as e:
        # Return bad gateway error code
        return JsonResponse(
            {"error": "Failed to reach ResRobot", "details": str(e)},
            status=502,
        )

    return JsonResponse({"stops": stops}, status=200)

# /api/travel-planner/trips/search/
@require_GET
def trip_search(request):

    # Initialize and extract query parameters (origin id and destination id)
    origin_id = request.GET.get("originId")
    dest_id = request.GET.get("destId")

    if not origin_id or not dest_id:
        # Return bad request status message
        return JsonResponse({"error": "Missing query parameters"}, status=400)

    try:
        trips = get_trips_for_ids(origin_id, dest_id)
    except requests.RequestException as e:
        # Return bad gateway error code
        return JsonResponse(
            {"error": "Failed to reach ResRobot", "details": str(e)},
            status=502,
        )

    return JsonResponse({"trips": trips}, status=200)


# /api/travel-planner/full-trip/search/
@require_GET
def full_trip_search(request):
    """
        GET /api/travel-planner/full-trip/search/?origin=Göteborg+Centralstation&destination=Göteborg+Korsvägen

        1. Look up origin and destination by NAME
        2. Retrieve their extIds
        3. Fetch trips between those extIds
    """

    # Read origin and destination names from query
    origin_name = (request.GET.get("origin") or "").strip()
    dest_name = (request.GET.get("destination") or "").strip()

    if not origin_name or not dest_name:
        return JsonResponse(
            {"error": "Missing query parameters"}, status=400,
        )

    try:
        # Find best matching origin stop
        origin_stop = find_best_stop(origin_name)
        if not origin_stop:
            return JsonResponse(
                {"error": f"No stop found for origin `{origin_name}`"},
                status=404
            )

        # Find best matching destination stop
        dest_stop = find_best_stop(dest_name)
        if not dest_stop:
            return JsonResponse(
                {"error": f"No stop found for destination `{dest_name}`"},
                status=404
            )

        # Extract extIds
        origin_id = origin_stop["extId"]
        dest_id = dest_stop["extId"]

        # Fetch trips between these two extIds
        trips = get_trips_for_ids(origin_id, dest_id)

    except requests.RequestException as e:
        return JsonResponse(
            {"error": "Failed to reach ResRobot", "details": str(e)},
            status=502,
        )

    # Return matched stops + trips
    return JsonResponse(
        {
            "origin": origin_stop,
            "destination": dest_stop,
            "trips": trips,
        }
    )