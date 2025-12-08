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

import os
from pathlib import Path
import requests  # to make HTTP calls
from django.http import JsonResponse  # to return JSON back to client
from django.views.decorators.http import require_GET  # ensure this view only accepts GET requests
from dotenv import load_dotenv  # Load env file and read API key
import sqlite3  # SQLite access
from datetime import datetime  # to calculate hour and day_of_week

# Load .env from the project root (team8/.env)
# __file__ variable set to the path of current py file
# Path() --> wraps it in a path object
# resolve() --> turns it into an absolute path
# parent[3] --> sequence of parent directories 3 steps up
BASE_DIR = Path(__file__).resolve().parents[3]  # .../team8
load_dotenv(BASE_DIR / ".env")

# Path to the ML SQLite DB (bus_data)
DB_PATH = BASE_DIR / "stip_backend" / "ml_service" / "api" / "data" / "db.sqlite3"
# Path to the static bus table DB (bus_table_information)
BUS_INFO_DB_PATH = BASE_DIR / "stip_backend" / "travel_planner" / "bus_table_information.db"
# Initialize base url for ResRobot API
RESROBOT_STOP_SEARCH_URL = "https://api.resrobot.se/v2.1/location.name"
RESROBOT_TRIP_SEARCH_URL = "https://api.resrobot.se/v2.1/trip"

# ML prediction service URL
ML_SERVICE_URL = os.getenv(
    "ML_SERVICE_URL",
    "http://127.0.0.1:8001/api/predict/",
)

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


# Calculate the season number for date in search
def compute_season(dt: datetime) -> int:
    """
    Map month -> season code used by the ML pipeline.
    0. winter (Dec–Feb), 1: spring (Mar–May), 2: summer (Jun–Aug), 3: autumn (Sep–Nov)
    """
    m = dt.month
    if m in (12, 1, 2):
        return 0
    if m in (3, 4, 5):
        return 1
    if m in (6, 7, 8):
        return 2
    return 3


# Function to call ml_service and return json response
def call_ml_service(features: dict) -> tuple[int | None, str | None, float | None]:
    """
    Call the ml_service with feature payload and
    returns is_late, confidence_score, predicted_delay_seconds

    features contain:
      - date
      - route_id
      - route_type
      - route_direction
      - hour
      - day_of_week
      - stop_sequence
      - season
    """

    if not ML_SERVICE_URL:
        print("Error: ML_SERVICE_URL not found")
        return None, None, None

    try:
        resp = requests.post(ML_SERVICE_URL, json=features, timeout=5)
        resp.raise_for_status()
        data = resp.json()

        # Extract fields
        is_late = data.get("is_late")
        confidence_score = data.get("confidence_score")
        predicted_delay = data.get("predicted_delay_seconds")

        return is_late, confidence_score, predicted_delay

    except Exception as e:
        print("Error calling ML prediction API:", e)
        return None, None, None

def get_hist_delay_for_line(line_name: str) -> float | None:
    """
    Look up the precomputed historical delay for a given line_name
    (Like "1" or "13") from the bus_data table.

    """
    # Validate that line_name is found or existing
    if not line_name:
        return None

    key = str(line_name).strip()

    # Validation that DB exists
    if not DB_PATH.exists():
        print("DB file does not exist:", DB_PATH)
        return None

    try:
        with sqlite3.connect(DB_PATH) as conn:
            cur = conn.cursor()
            # Just grab ONE example value for this line_name
            cur.execute(
                """
                SELECT hist_avg_delay
                FROM bus_data
                WHERE TRIM(line_name) = ?
                LIMIT 1
                """,
                (key,),
            )
            row = cur.fetchone()
    except Exception as e:
        print("[delay_lookup] ERROR when querying DB:", e)
        return None

    if not row:
        print(f"[delay_lookup] No hist_avg_delay found for line_name='{key}'")
        return None

    hist_value = row[0]
    print(f"[delay_lookup] line_name='{key}' -> hist_avg_delay={hist_value}")

    return float(hist_value)


def get_delays_for_line_time(
    line_name: str,
    origin_date: str | None,
    origin_time: str | None,
) -> tuple[float | None, float | None]:
    """
    Look up both:
    1. ground_truth (actual delay label in seconds)
    2. hist_avg_delay (already calculated average historical delay)

    for a specific line at the given hour and day_of_week, and if available
    also for a specific route_id, stop_sequence and route_direction.

    We get hour + day_of_week from the origin date/time of the trip.
    hour: 0-23
    day_of_week: 0 = Monday ... 6 = Sunday

    Returns: (ground_truth, hist_avg_delay, matched_date)
    """
    # If no line_name or origin date/time was found
    if not line_name or not origin_date or not origin_time:
        return (None, None)

    # Parse date+time from the ResRobot strings
    try:
        # Most responses are "YYYY-MM-DD" and "HH:MM:SS"
        dt = datetime.strptime(f"{origin_date} {origin_time}", "%Y-%m-%d %H:%M:%S")
    except ValueError:
        try:
            # Fallback if time is "HH:MM"
            dt = datetime.strptime(f"{origin_date} {origin_time}", "%Y-%m-%d %H:%M")
        except ValueError as e:
            print("Failed to parse datetime:", e)
            return None, None

    hour = dt.hour               # 0-23
    day_of_week = dt.weekday()   # 0=Mon ... 6=Sun

    key_line = str(line_name).strip()

    if not DB_PATH.exists():
        print("DB file does not exist:", DB_PATH)
        return None, None

    try:
        with sqlite3.connect(DB_PATH) as conn:
            cur = conn.cursor()
            # ONE row for this line/hour/day_of_week.
            # We order by stop_sequence ASC so we always pick
            # the first stop in the route
            cur.execute(
                """
                SELECT ground_truth, hist_avg_delay
                FROM bus_data
                WHERE TRIM(line_name) = ?
                  AND hour = ?
                  AND day_of_week = ?
                ORDER BY stop_sequence ASC 
                LIMIT 1
                """,
                (key_line, hour, day_of_week),
            )
            row = cur.fetchone()
    except Exception as e:
        print("ERROR when querying DB:", e)
        return None, None

    if not row:
        print(
            f"No row for line='{key_line}', "
            f"hour={hour}, day_of_week={day_of_week}"
        )
        return None, None

    ground_truth, hist_delay = row

    gt_val = float(ground_truth) if ground_truth is not None else None
    hist_val = float(hist_delay) if hist_delay is not None else None

    print(
        f"line='{key_line}', hour={hour}, dow={day_of_week} "
        f"-> ground_truth={gt_val}, hist_avg_delay={hist_val}"
    )

    return gt_val, hist_val

def fetch_stops_by_name(query: str) -> list[dict]:
    """
    Call ResRobot and return a simple list of stops
    Only keep stops which have BUS traffic (products bit 128).
    """

    # Build ResRobot URL query parameters
    params = {
        "input": query,
        "format": "json",
        "accessId": get_api_key(),
    }

    response = requests.get(RESROBOT_STOP_SEARCH_URL, params=params, timeout=5)
    response.raise_for_status()

    data = response.json()
    full_data_list = data.get("stopLocationOrCoordLocation")
    if full_data_list is None:
        full_data_list = data.get("StopLocation", [])

    if isinstance(full_data_list, dict):
        full_data_list = [full_data_list]

    stops: list[dict] = []
    BUS_BIT = 128  # from Trafiklab "common request products": buses

    for item in full_data_list:
        # In stopLocationOrCoordLocation, actual data is under "StopLocation"
        stop = item.get("StopLocation") if isinstance(item, dict) else None
        if not stop:
            # Might already be a StopLocation object
            stop = item if isinstance(item, dict) else None
        if not stop:
            continue

        # Filter to only stops that have buses (products bit 128 set)
        products_mask_raw = stop.get("products")
        try:
            products_mask = int(products_mask_raw)
        except (TypeError, ValueError):
            products_mask = 0

        if products_mask & BUS_BIT == 0:
            # This stop has no bus traffic, skip it
            continue

        stops.append(
            {
                "extId": stop.get("extId"),
                "name": stop.get("name"),
            }
        )

    return stops


def find_best_stop(query: str) -> dict | None:
    """
    Pick the best matching stop for the input name, or None if none was found.
    1. Try exact name match
    2. Fallback: first result

    fetch_stops_by_name already restricts this to bus stops.
    """

    stops = fetch_stops_by_name(query)
    if not stops:
        return None

    q_lower = query.lower()

    for stop in stops:
        name = (stop.get("name") or "").lower()
        if name == q_lower:
            return stop

    return stops[0]


def get_trips_for_ids(origin_id: str, dest_id: str) -> list[dict]:
    """
    Call ResRobot trip API for given origin/dest extIds and return simplified trips.

    Request only buses (products=128) from SL (operators=275).
    From the returned trips, only keep trips that contain an SL BUS
    (catCode == "7", operatorCode == "275").
    """

    params = {
        "format": "json",
        "originId": origin_id,
        "destId": dest_id,
        "passlist": "true",
        "showPassingPoints": "true",
        "accessId": get_api_key(),
        # Request only bus products and SL as operator
        "products": "128",
        "operators": "275",
    }

    response = requests.get(RESROBOT_TRIP_SEARCH_URL, params=params, timeout=5)
    response.raise_for_status()

    data = response.json()
    raw_trips = data.get("Trip", [])

    trips: list[dict] = []

    for raw_trip in raw_trips:
        origin = raw_trip.get("Origin", {}) or {}
        destination = raw_trip.get("Destination", {}) or {}

        duration_iso = raw_trip.get("duration") or raw_trip.get("rtDuration")
        duration_minutes = duration_iso_to_minutes(duration_iso)

        journeys = raw_trip.get("LegList", {}).get("Leg", [])
        if isinstance(journeys, dict):
            journeys = [journeys]

        # Identify the SL bus leg for this trip
        main_journey = None
        main_product = None

        for journey in journeys:
            # Only consider public transport legs
            if journey.get("type") != "JNY":
                continue

            products = journey.get("Product") or []
            if isinstance(products, dict):
                products = [products]

            for p in products:
                cat_code = str(p.get("catCode") or "")
                operator_code = str(p.get("operatorCode") or "")

                # catCode=7 => bus, operator 275 => SL
                is_bus = cat_code == "7"
                is_sl = operator_code == "275"

                if is_bus and is_sl:
                    main_journey = journey
                    main_product = p
                    break

            if main_journey:
                break

        # If this trip has no SL bus leg at all, skip it
        if not main_journey or not main_product:
            continue

        num_stops = None
        line_name = None
        line_id = None

        # Count stops on this SL bus journey
        stops_data = main_journey.get("Stops", {}).get("Stop")
        if isinstance(stops_data, dict):
            stops_data = [stops_data]
        if isinstance(stops_data, list):
            num_stops = len(stops_data)

        # Extract line info from the chosen Product.
        # Prefer numeric line identifiers for DB lookup (I.e. "1").
        line_name = (
            main_product.get("displayNumber")
            or main_product.get("line")
            or main_product.get("num")
            or main_product.get("name")
        )
        line_id = main_product.get("lineId") or main_product.get("num")

        ground_truth_delay: float | None = None
        hist_delay_seconds: float | None = None

        # placeholders for ML result
        ml_is_late: int | None = None
        ml_confidence_score: str | None = None
        ml_predicted_delay_seconds: float | None = None

        origin_date = origin.get("date")
        origin_time = origin.get("time")

        # Historical label & avg
        if line_name and origin_date and origin_time:
            gt_val, hist_val = get_delays_for_line_time(
                line_name, origin_date, origin_time
            )
            ground_truth_delay = gt_val
            hist_delay_seconds = hist_val

        if hist_delay_seconds is None and line_name:
            hist_delay_seconds = get_hist_delay_for_line(line_name)

        # Build features for ML and call ml_service
        dt: datetime | None = None
        if origin_date and origin_time:
            for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M"):
                try:
                    dt = datetime.strptime(f"{origin_date} {origin_time}", fmt)
                    break
                except ValueError:
                    continue

        hour: int | None = dt.hour if dt else None
        day_of_week: int | None = dt.weekday() if dt else None
        season: int | None = compute_season(dt) if dt else None

        # route_type is always 700 for buses
        route_type: int | None = 700

        # stop_sequence for the origin stop within this Leg
        stop_sequence: int | None = None
        if isinstance(stops_data, list):
            origin_ext = origin.get("id") or origin.get("extId")
            origin_name = origin.get("name")
            for idx, s in enumerate(stops_data, start=1):
                s_ext = s.get("id") or s.get("extId")
                s_name = s.get("name")
                if (origin_ext and s_ext == origin_ext) or (
                    origin_name and s_name == origin_name
                ):
                    stop_sequence = idx
                    break
            if stop_sequence is None and stops_data:
                # treat origin as first stop
                stop_sequence = 1

        # route_direction from journey metadata
        route_direction_raw = (
            main_journey.get("directionId")
            or main_journey.get("dir")
            or main_journey.get("direction")
        )
        try:
            route_direction: int | None = int(route_direction_raw)
        except (TypeError, ValueError):
            route_direction = 0  # safe default

        # Only call ML if we have the key features
        if dt and line_id and stop_sequence is not None:
            ml_features = {
                "date": origin_date,
                "route_id": line_id,
                "route_type": route_type,
                "route_direction": route_direction,
                "hour": hour,
                "day_of_week": day_of_week,
                "stop_sequence": stop_sequence,
                "season": season,
                "line_name": line_name,
                "hist_avg_delay": hist_delay_seconds,
            }
            (
                ml_is_late,
                ml_confidence_score,
                ml_predicted_delay_seconds,
            ) = call_ml_service(ml_features)

        trips.append(
            {
                "originName": origin.get("name"),
                "destinationName": destination.get("name"),
                "totalDuration": duration_iso,
                "totalDurationMinutes": duration_minutes,
                "numStops": num_stops,
                "lineName": line_name,
                "lineId": line_id,
                "originTime": origin_time,
                "originDate": origin_date,
                "destinationTime": destination.get("time"),
                "destinationDate": destination.get("date"),
                "groundTruthDelay": ground_truth_delay,
                "histAvgDelaySeconds": hist_delay_seconds,
                # ML prediction fields in response
                "mlIsLate": ml_is_late,
                "mlConfidenceScore": ml_confidence_score,
                "mlPredictedDelaySeconds": ml_predicted_delay_seconds,
            }
        )

    return trips


# /api/travel-planner/stops/search/
@require_GET
def stop_search(request):
    query = request.GET.get("q", "").strip()
    if not query:
        return JsonResponse({"error": "Missing query parameters"}, status=400)

    try:
        stops = fetch_stops_by_name(query)
    except requests.RequestException as e:
        return JsonResponse(
            {"error": "Failed to reach ResRobot", "details": str(e)},
            status=502,
        )

    # If filtering to bus stops removed everything, return error
    if not stops:
        return JsonResponse(
            {"error": "No bus stops found matching that query."},
            status=404,
        )

    return JsonResponse({"stops": stops}, status=200)


# /api/travel-planner/trips/search/
@require_GET
def trip_search(request):
    origin_id = request.GET.get("originId")
    dest_id = request.GET.get("destId")

    if not origin_id or not dest_id:
        return JsonResponse({"error": "Missing query parameters"}, status=400)

    try:
        trips = get_trips_for_ids(origin_id, dest_id)
    except requests.RequestException as e:
        return JsonResponse(
            {"error": "Failed to reach ResRobot", "details": str(e)},
            status=502,
        )

    # return clear error when no SL bus trips were found
    if not trips:
        return JsonResponse(
            {"error": "No SL bus trips found between the given stops."},
            status=404,
        )

    return JsonResponse({"trips": trips}, status=200)


# /api/travel-planner/full-trip/search/
@require_GET
def full_trip_search(request):
    """
    GET /api/travel-planner/full-trip/search/?origin=Bropacken&destination=Celsiusgatan

    1. Look up origin and destination by NAME
    2. Retrieve their extIds
    3. Fetch trips between those extIds
    """

    origin_name = (request.GET.get("origin") or "").strip()
    dest_name = (request.GET.get("destination") or "").strip()

    if not origin_name or not dest_name:
        return JsonResponse(
            {"error": "Missing query parameters"}, status=400,
        )

    try:
        origin_stop = find_best_stop(origin_name)
        if not origin_stop:
            return JsonResponse(
                {"error": f"No bus stop found for origin `{origin_name}`"},
                status=404,
            )

        dest_stop = find_best_stop(dest_name)
        if not dest_stop:
            return JsonResponse(
                {"error": f"No bus stop found for destination `{dest_name}`"},
                status=404,
            )

        origin_id = origin_stop["extId"]
        dest_id = dest_stop["extId"]

        trips = get_trips_for_ids(origin_id, dest_id)

        # error when no SL bus trips exist between these stops
        if not trips:
            return JsonResponse(
                {
                    "error": (
                        "No SL bus trips found between the selected stops. "
                        "Try a different time or nearby bus stops."
                    )
                },
                status=404,
            )

    except requests.RequestException as e:
        return JsonResponse(
            {"error": "Failed to reach ResRobot", "details": str(e)},
            status=502,
        )

    return JsonResponse(
        {
            "origin": origin_stop,
            "destination": dest_stop,
            "trips": trips,
        }
    )

# /api/travel-planner/bus-lines/
@require_GET
def bus_lines(request):
    """
    Return an overview of all SL bus lines (one entry per line + direction),
    including:
      * lineName (route_short_name --> "1")
      * headsign
      * originStopName / destinationStopName
      * numStops
      * histAvgDelaySeconds (avg hist_avg_delay from bus_data)
      * stops[] (ordered list of stops with sequence + id + name)
    """

    # Read static bus stop table from bus_table_information.db
    if not BUS_INFO_DB_PATH.exists():
        return JsonResponse(
            {"error": f"Bus info DB not found at {BUS_INFO_DB_PATH}"},
            status=500,
        )

    try:
        with sqlite3.connect(BUS_INFO_DB_PATH) as conn:
            cur = conn.cursor()
            cur.execute(
                """
                SELECT route_short_name,
                       direction_id,
                       stop_headsign,
                       stop_sequence,
                       stop_id,
                       stop_name
                FROM bus_stop_sequence
                ORDER BY route_short_name, direction_id, stop_sequence
                """
            )
            rows = cur.fetchall()
    except Exception as e:
        print("ERROR reading bus_stop_sequence:", e)
        return JsonResponse(
            {"error": "Failed to read bus stop table"},
            status=500,
        )

    if not rows:
        return JsonResponse({"busLines": []}, status=200)

    # key: (route_short_name, direction_id as string)
    lines_map: dict[tuple[str, str], dict] = {}

    for route_short_name, direction_id, trip_headsign, stop_sequence, stop_id, stop_name in rows:
        dir_str = str(direction_id)
        key = (route_short_name, dir_str)

        line_entry = lines_map.get(key)
        if not line_entry:
            # Initialize a new line+direction
            try:
                dir_int = int(direction_id)
            except (TypeError, ValueError):
                dir_int = 0

            line_entry = {
                "lineName": route_short_name,
                "directionId": dir_int,
                "headsign": trip_headsign,
                "stops": [],
            }
            lines_map[key] = line_entry

        # Add stop
        try:
            seq_int = int(stop_sequence)
        except (TypeError, ValueError):
            seq_int = 0

        line_entry["stops"].append(
            {
                "stopSequence": seq_int,
                "stopId": stop_id,
                "stopName": stop_name,
            }
        )

        # Store the first non-empty headsign we see
        if not line_entry.get("headsign") and trip_headsign:
            line_entry["headsign"] = trip_headsign

    # Post-process each line: sort stops, set origin/destination, numStops, fallback headsign
    for key, line_entry in lines_map.items():
        stops = line_entry["stops"]
        stops.sort(key=lambda s: s["stopSequence"])

        if stops:
            line_entry["originStopName"] = stops[0]["stopName"]
            line_entry["destinationStopName"] = stops[-1]["stopName"]
        else:
            line_entry["originStopName"] = None
            line_entry["destinationStopName"] = None

        line_entry["numStops"] = len(stops)

        # If headsign is still missing, use last stop name as a fallback
        if not line_entry.get("headsign") and stops:
            line_entry["headsign"] = stops[-1]["stopName"]

    # Attach delay stats from ML DB (db.sqlite3 / bus_data)
    stats_rows = []
    if DB_PATH.exists():
        try:
            with sqlite3.connect(DB_PATH) as conn:
                cur = conn.cursor()
                cur.execute(
                    """
                    SELECT TRIM(line_name) AS line_name,
                           route_direction,
                           AVG(hist_avg_delay) AS avg_hist,
                           AVG(ground_truth) AS avg_gt
                    FROM bus_data
                    GROUP BY TRIM(line_name), route_direction
                    """
                )
                stats_rows = cur.fetchall()
        except Exception as e:
            print("ERROR reading bus_data:", e)
            stats_rows = []
    else:
        print("ML DB does not exist:", DB_PATH)

    stats_map: dict[tuple[str, str], dict] = {}
    for line_name, route_direction, avg_hist, avg_gt in stats_rows:
        stats_map[(str(line_name), str(route_direction))] = {
            "hist": avg_hist,
            "gt": avg_gt,
        }

    # Apply stats to each line entry
    for (route_short_name, dir_str), line_entry in lines_map.items():
        stat = stats_map.get((route_short_name, dir_str))
        if stat:
            line_entry["histAvgDelaySeconds"] = (
                float(stat["hist"]) if stat["hist"] is not None else None
            )
            line_entry["avgGroundTruthSeconds"] = (
                float(stat["gt"]) if stat["gt"] is not None else None
            )
        else:
            line_entry["histAvgDelaySeconds"] = None
            line_entry["avgGroundTruthSeconds"] = None

    # Sort lines output: numeric lineName first, then direction
    def line_sort_key(item: tuple[tuple[str, str], dict]):
        (line_name, dir_str), entry = item
        try:
            n = int(line_name)
        except (TypeError, ValueError):
            n = 9999
        return (n, line_name, entry["directionId"])

    sorted_lines = [entry for _, entry in sorted(lines_map.items(), key=line_sort_key)]

    return JsonResponse({"busLines": sorted_lines}, status=200)
