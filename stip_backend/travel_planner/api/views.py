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

# Path to the ML SQLite DB
DB_PATH = BASE_DIR / "stip_backend" / "ml_service" / "api" / "data" / "db.sqlite3"
# Path to the static bus table DB
BUS_INFO_DB_PATH = BASE_DIR / "stip_backend" / "travel_planner" / "bus_table_information.db"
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
        print("[delay_lookup] DB file does not exist:", DB_PATH)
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


def normalize_stop_name(name: str | None) -> str:
    """
    Normalize stop names so we can match ResRobot names like
    "Broparken (Stockholm kn)" with static names "Broparken".

    - lowercases
    - trims whitespace
    - strips trailing ' ( ... )' parts
    """
    if not name:
        return ""
    s = name.strip().lower()
    idx = s.find(" (")
    if idx != -1:
        s = s[:idx]
    return s


def get_stop_context_for_leg(
    line_name: str | None,
    origin_stop_name: str | None,
    destination_stop_name: str | None,
) -> tuple[str | None, int | None, int | None]:
    """
    Use the static bus_stop_sequence table to figure out:

      * which route_id
      * which route_direction (direction_id 0/1)
      * which stop_sequence the ORIGIN stop has on that line/direction

    We:
    - pull all rows for the given route_short_name (= line_name)
    - normalise stop names
    - match origin and destination
    - pick the direction where origin comes before destination, if possible
    """
    if not line_name or not origin_stop_name:
        return None, None, None

    if not BUS_INFO_DB_PATH.exists():
        print("[stop_seq_lookup] bus info DB does not exist:", BUS_INFO_DB_PATH)
        return None, None, None

    norm_origin = normalize_stop_name(origin_stop_name)
    norm_dest = normalize_stop_name(destination_stop_name)

    try:
        with sqlite3.connect(BUS_INFO_DB_PATH) as conn:
            cur = conn.cursor()
            cur.execute(
                """
                SELECT route_id, direction_id, stop_sequence, stop_name
                FROM bus_stop_sequence
                WHERE route_short_name = ?
                """,
                (line_name,),
            )
            rows = cur.fetchall()
    except Exception as e:
        print("ERROR querying bus_stop_sequence:", e)
        return None, None, None

    if not rows:
        print(f"No rows in bus_stop_sequence for line '{line_name}'")
        return None, None, None

    # Build mapping: direction_id --> {normalized_stop_name: stop_sequence}
    # and track one route_id per direction
    by_dir: dict[str, dict[str, int]] = {}
    route_id_by_dir: dict[str, str] = {}

    for route_id, direction_id, stop_seq, stop_name in rows:
        dir_key = str(direction_id)
        route_id_by_dir.setdefault(dir_key, route_id)

        norm_name = normalize_stop_name(stop_name)
        if not norm_name:
            continue
        dmap = by_dir.setdefault(dir_key, {})
        # if the same stop appears several times, keep the smallest sequence
        if norm_name not in dmap or stop_seq < dmap[norm_name]:
            dmap[norm_name] = int(stop_seq)

    candidates: list[tuple[str, str, int, int | None]] = []
    for dir_key, stops_map in by_dir.items():
        o_seq = stops_map.get(norm_origin)
        if o_seq is None:
            continue
        d_seq = stops_map.get(norm_dest) if norm_dest else None
        route_id = route_id_by_dir.get(dir_key)
        if not route_id:
            continue
        candidates.append((route_id, dir_key, o_seq, d_seq))

    if not candidates:
        print(
            f"No matching origin stop '{origin_stop_name}' "
            f"for line '{line_name}'"
        )
        return None, None, None

    # Choose best candidate
    if norm_dest:
        # Prefer candidate where origin comes before destination
        with_order = [c for c in candidates if c[3] is not None and c[2] < c[3]]
        if with_order:
            # choose the one with the largest distance between stops
            route_id, dir_key, o_seq, _ = max(
                with_order,
                key=lambda x: x[3] - x[2],  # type: ignore[index]
            )
        else:
            route_id, dir_key, o_seq, _ = candidates[0]
    else:
        route_id, dir_key, o_seq, _ = candidates[0]

    try:
        dir_int = int(dir_key)
    except ValueError:
        dir_int = None

    print(
        f"line='{line_name}', origin='{origin_stop_name}', "
        f"dest='{destination_stop_name}' -> route_id={route_id}, "
        f"direction={dir_int}, stop_sequence={o_seq}"
    )

    return route_id, dir_int, o_seq

def get_delays_for_line_time(
    line_name: str,
    origin_date: str | None,
    origin_time: str | None,
    route_id: str | None = None,
    route_direction: int | None = None,
    stop_sequence: int | None = None,
) -> tuple[float | None, float | None, str | None]:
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
        return (None, None, None)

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
            return None, None, None

    hour = dt.hour               # 0-23
    day_of_week = dt.weekday()   # 0=Mon ... 6=Sun

    key_line = str(line_name).strip()

    if not DB_PATH.exists():
        print("DB file does not exist:", DB_PATH)
        return None, None, None

    # Build SQL dynamically so we can optionally filter on route_id,
    # stop_sequence and route_direction.
    sql = """
        SELECT date, ground_truth, hist_avg_delay
        FROM bus_data
        WHERE TRIM(line_name) = ?
          AND hour = ?
          AND day_of_week = ?
    """
    params: list[object] = [key_line, hour, day_of_week]

    if route_id is not None:
        sql += " AND route_id = ?"
        params.append(route_id)

    if route_direction is not None:
        sql += " AND route_direction = ?"
        params.append(route_direction)

    if stop_sequence is not None:
        sql += " AND stop_sequence = ?"
        params.append(stop_sequence)

    # If multiple days exist, take the most recent one
    sql += " ORDER BY date DESC LIMIT 1"

    try:
        with sqlite3.connect(DB_PATH) as conn:
            cur = conn.cursor()
            cur.execute(sql, params)
            row = cur.fetchone()
    except Exception as e:
        print("ERROR when querying DB:", e)
        return None, None, None

    if not row:
        print(
            "No row for "
            f"line='{key_line}', hour={hour}, dow={day_of_week}, "
            f"route_id={route_id}, stop_seq={stop_sequence}, dir={route_direction}"
        )
        return None, None, None

    row_date, ground_truth, hist_delay = row

    gt_val = float(ground_truth) if ground_truth is not None else None
    hist_val = float(hist_delay) if hist_delay is not None else None
    date_str = str(row_date) if row_date is not None else None

    print(
        f"line='{key_line}', hour={hour}, dow={day_of_week}, "
        f"route_id={route_id}, stop_seq={stop_sequence}, dir={route_direction} "
        f"-> date={date_str}, ground_truth={gt_val}, hist_avg_delay={hist_val}"
    )

    return gt_val, hist_val, date_str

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

        # Origin & destination **for this bus jorney**, used for stop_sequence lookup
        leg_origin = (main_journey.get("Origin") or {}) if main_journey else {}
        leg_destination = (main_journey.get("Destination") or {}) if main_journey else {}

        leg_origin_name = leg_origin.get("name")
        leg_destination_name = leg_destination.get("name")

        # Use the bus-leg origin time if available, otherwise fall back
        origin_date = leg_origin.get("date") or origin.get("date")
        origin_time = leg_origin.get("time") or origin.get("time")

        # Calculate hour and day_of_week for debug (independent of DB query)
        origin_hour: int | None = None
        origin_day_of_week: int | None = None
        if origin_date and origin_time:
            try:
                dt = datetime.strptime(f"{origin_date} {origin_time}", "%Y-%m-%d %H:%M:%S")
            except ValueError:
                try:
                    dt = datetime.strptime(f"{origin_date} {origin_time}", "%Y-%m-%d %H:%M")
                except ValueError:
                    dt = None
            if dt is not None:
                origin_hour = dt.hour
                origin_day_of_week = dt.weekday()

        # First try to get a very specific delay:
        # line + hour + day_of_week + route_id + stop_sequence + direction
        route_id_for_leg: str | None = None
        route_direction: int | None = None
        origin_stop_sequence: int | None = None

        if line_name and leg_origin_name:
            route_id_for_leg, route_direction, origin_stop_sequence = get_stop_context_for_leg(
                line_name,
                leg_origin_name,
                leg_destination_name,
            )

        ground_truth_delay: float | None = None
        hist_delay_seconds: float | None = None
        delay_lookup_date: str | None = None

        if line_name and origin_date and origin_time:
            gt_val, hist_val, date_str = get_delays_for_line_time(
                line_name,
                origin_date,
                origin_time,
                route_id=route_id_for_leg,
                route_direction=route_direction,
                stop_sequence=origin_stop_sequence,
            )
            ground_truth_delay = gt_val
            hist_delay_seconds = hist_val
            delay_lookup_date = date_str

        if hist_delay_seconds is None and line_name:
            hist_delay_seconds = get_hist_delay_for_line(line_name)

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
                # Debug fields
                "originHour": origin_hour,
                "originDayOfWeek": origin_day_of_week,
                "originStopSequence": origin_stop_sequence,
                "routeDirection": route_direction,
                "routeId": route_id_for_leg,
                "delayLookupDate": delay_lookup_date,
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