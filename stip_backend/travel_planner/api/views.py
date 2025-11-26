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
    data = response.json()
    return JsonResponse(data, safe=False)
