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

from django.shortcuts import render
from dotenv import load_dotenv
import os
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

# /api/stops/search
def stop_search(request):
    pass

# /api/trips/search
def trip_search(request):
    pass

