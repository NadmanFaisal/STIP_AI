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

import requests
import os
from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from dotenv import load_dotenv
from pathlib import Path # Path manipulation library

# Load .env from the project root (team8/.env)
# __file__ variable set to the path of current py file
# Path() --> wraps it in a path object
# resolve() --> turns it into an absolute path
# parent[3] --> sequence of parent directories 3 steps up
BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")

# Initialize base url for ResRobot API
RESROBOT_BASE_URL = "https://api.resrobot.se/v2.1/location.name"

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
        response = requests.get(RESROBOT_BASE_URL, params=params, timeout=5)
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

    # Return JSON response from successful API GET request
    data = response.json()
    return JsonResponse(data, safe=False)

# /api/trips/search
def trip_search(request):
    pass

