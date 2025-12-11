// Imports
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import type { Route } from "../../.react-router/types/app/+types/root";
import { FavoriteToggle } from "../components/FavoriteToggle";
import { MyFavorites } from "../components/MyFavorites";

// Meta function
export function meta({}: Route.MetaArgs) {
    return [
        { title: "STIP - User page" },
        {
            name: "description",
            content: "STIP - Home page for logged in users",
        }
    ]
}

// Types
type Stop = {
  extId: string;
  name: string;
};

type TripLeg = {
  type: string | null;
  mode: string | null; // "bus", "walk"
  originName: string | null;
  destinationName: string | null;
  originTime: string | null;
  originDate: string | null;
  destinationTime: string | null;
  destinationDate: string | null;
  lineName: string | null;
  lineId: string | null;
  groundTruthDelay: number | null;
  histAvgDelaySeconds: number | null;
  mlIsLate: number | null;
  mlConfidenceScore: string | null;
  mlPredictedDelaySeconds: number | null;
};

type Trip = {
  originName: string | null;
  destinationName: string | null;
  originTime: string | null;
  destinationTime: string | null;
  totalDurationMinutes: number | null;
  numStops: number | null;
  lineName: string | null;
  originDate: string | null;
  destinationDate: string | null;
  histAvgDelaySeconds: number | null;
  groundTruthDelay: number | null;
  mlIsLate: number | null;
  mlConfidenceScore: string | null;
  mlPredictedDelaySeconds: number | null;
  legs?: TripLeg[];
};

type BusStop = {
  stopSequence: number;
  stopId: string;
  stopName: string;
};

type BusLine = {
  routeId: string;
  routeLongName: string | null;
  lineName: string;
  directionId: number;
  headsign: string | null;
  originStopName: string | null;
  destinationStopName: string | null;
  numStops: number;
  histAvgDelaySeconds: number | null;
  avgGroundTruthSeconds: number | null;
  stops: BusStop[];
};

type FavoriteRouteStopItem = {
  id: number;
  user?: number;
  stop_id: number;
  stop_name: string;
  route_id: string;
  route_short_name: string;
  route_long_name: string;
  direction_id: number;
  direction_name: string;
  window_start: string; // "HH:MM:SS"
  window_end: string; // "HH:MM:SS"
  days_of_week: number[]; // 0 = Monday ... 6 = Sunday
};

// Payload shape for creating a FavoriteRouteStop via user_service API
type FavoriteRouteStopPayload = {
  stop_id: number;
  stop_name: string;
  route_id: string;
  route_short_name: string;
  route_long_name: string;
  direction_id: number;
  direction_name: string;
  window_start: string; // HH:MM:SS
  window_end: string; // HH:MM:SS
  days_of_week: number[]; // 0 = Monday --> 6 = Sunday
};

const DOW_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function formatDaysOfWeek(days: number[]): string {
  if (!days || days.length === 0) return "No days selected";
  // Normalize + sort just in case
  const uniqueSorted = Array.from(new Set(days)).sort((a, b) => a - b);

  if (uniqueSorted.length === 7) return "Every day";
  if (uniqueSorted.join(",") === "0,1,2,3,4") return "Weekdays";
  if (uniqueSorted.join(",") === "5,6") return "Weekends";

  return uniqueSorted
    .map((d) => DOW_LABELS[d] ?? `Day${d}`)
    .join(", ");
}

// Helper to build a FavoriteRouteStop payload from a BusLine + representative BusStop
function buildFavoriteRouteStopPayload(
  line: BusLine,
  stop: BusStop,
  options?: {
    windowStart?: string;
    windowEnd?: string;
    daysOfWeek?: number[];
  }
): FavoriteRouteStopPayload {
  const window_start = options?.windowStart ?? "07:00:00";
  const window_end = options?.windowEnd ?? "09:00:00";
  const days_of_week = options?.daysOfWeek ?? [0, 1, 2, 3, 4]; // weekdays by default

  return {
    stop_id: Number(stop.stopId),
    stop_name: stop.stopName,

    // Use backend's routeId when available, otherwise fall back to lineName
    route_id: String(line.routeId ?? line.lineName),

    route_short_name: line.lineName,
    route_long_name:
      line.routeLongName ??
      (line.originStopName && line.destinationStopName
        ? `${line.originStopName} → ${line.destinationStopName}`
        : ""),

    direction_id: line.directionId,
    direction_name: line.headsign ?? "",

    window_start,
    window_end,
    days_of_week,
  };
}

// format a positive number of seconds into a user-readable string
function formatDelaySeconds(seconds: number): string {
  const total = Math.round(seconds); // 96.8 --> 97

  const minutes = Math.floor(total / 60); // 97 --> 1
  const secs = total % 60; // 97 --> 37

  if (minutes === 0) {
    // Only seconds
    return `${secs} second${secs === 1 ? "" : "s"}`;
  }

  if (secs === 0) {
    // Exact minutes
    return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  }

  // Minutes + seconds
  return `${minutes} minute${minutes === 1 ? "" : "s"} and ${secs} second${
    secs === 1 ? "" : "s"
  }`;
}

const THRESHOLD_SECONDS_ML = 5;

function renderPredictedDelayLabel(
  predictedSeconds: number,
  isLate: number | null,
  confidenceScore: string | null
) {
  const raw = predictedSeconds;
  const absSeconds = Math.round(Math.abs(raw));

  let text: string;

  if (absSeconds <= THRESHOLD_SECONDS_ML) {
    text = "on time";
  } else {
    const formatted = formatDelaySeconds(absSeconds);
    if (raw > 0) {
      text = `Estimated arrival: ${formatted} late`;
    } else {
      text = `Estimated arrival: ${formatted} early`;
    }
  }

  const labelPrefix =
    isLate === 1
      ? "Likely late – "
      : isLate === 0
      ? "Likely on time – "
      : "Delay estimate: ";

  let confidenceFragment: string | null = null;
  if (confidenceScore != null) {
    const trimmed = String(confidenceScore).trim();
    const num = parseFloat(trimmed.replace("%", ""));
    if (!Number.isNaN(num)) {
      const pct = num <= 1 ? num * 100 : num;
      const rounded = Math.round(pct);
      confidenceFragment = `${rounded}% confidence`;
    }
  }

  return (
    <>
      {labelPrefix}
      {text}
      {confidenceFragment && <span> · {confidenceFragment}</span>}
    </>
  );
}

// Helper: build a stable key for favoriting a trip
function buildTripFavoriteKey(t: Trip): string {
  return [
    t.lineName ?? "",
    t.originName ?? "",
    t.destinationName ?? "",
    t.originTime ?? "",
    t.destinationTime ?? "",
  ].join("|");
}

// ResRobot URLs
const API_BASE_URL = "http://127.0.0.1:8002/api/travel-planner";
const USER_SERVICE_BASE_URL = "http://127.0.0.1:8000/api";
const STOP_SEARCH_URL = `${API_BASE_URL}/stops/search/`;
const TRIP_SEARCH_URL = `${API_BASE_URL}/trips/search/`;
const FULL_TRIP_SEARCH_URL = `${API_BASE_URL}/full-trip/search/`;
const BUS_LINES_URL = `${API_BASE_URL}/bus-lines/`;
// user_service URL
const FAVORITES_URL = `${USER_SERVICE_BASE_URL}/favorites/`;

// Default export from this file --> Home page for logged in users
export default function UserPage() {
  const { token, logout, isHydrated } = useAuth();
  // Form state for single stop search
  const [stop, setStop] = useState("");
  // Form state for trip search
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  // UI state
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Result state
  const [stops, setStops] = useState<Stop[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [matchedOrigin, setMatchedOrigin] = useState<Stop | null>(null);
  const [matchedDestination, setMatchedDestination] = useState<Stop | null>(
    null
  );

  // Bus lines table state
  const [busLines, setBusLines] = useState<BusLine[]>([]);
  const [busLinesError, setBusLinesError] = useState<string | null>(null);
  const [expandedLineKey, setExpandedLineKey] = useState<string | null>(null);

  // Favorites from user_service (FavoriteRouteStop)
  const [routeStopFavorites, setRouteStopFavorites] = useState<
    FavoriteRouteStopItem[]
  >([]);
  const [routeStopFavError, setRouteStopFavError] = useState<string | null>(
    null
  );
  const [routeStopFavLoading, setRouteStopFavLoading] = useState(false);

  // Helper: compute a unique key for a line+direction (used to match favorites)
  function getBusLineKey(line: BusLine): string {
    // Use route_id + direction when possible; fall back to lineName+directionId
    const routeIdPart = line.routeId || line.lineName;
    return `${routeIdPart}|${line.directionId}`;
  }

  function getFavoriteKeyFromFavoriteRouteStop(fav: FavoriteRouteStopItem) {
    return `${fav.route_id}|${fav.direction_id}`;
  }

  // Load full bus-lines table once on mount
  useEffect(() => {
    async function fetchBusLines() {
      try {
        setBusLinesError(null);
        const response = await fetch(BUS_LINES_URL, { method: "GET" });

        if (!response.ok) {
          const data = await response.json().catch(() => null);
          const message =
            (data && data.error) ||
            `Failed to load bus lines (${response.status})`;
          throw new Error(message);
        }

        const data = await response.json();
        console.log("Bus lines response:", data);
        setBusLines(data.busLines ?? []);
      } catch (err: any) {
        console.error(err);
        setBusLinesError(err.message || "Failed to load bus lines.");
      }
    }

    fetchBusLines();
  }, []);

  // Load FavoriteRouteStop entries from user_service
  useEffect(() => {
    if (!token) return;

    async function loadRouteStopFavorites() {
      try {
        setRouteStopFavLoading(true);
        setRouteStopFavError(null);

        const resp = await fetch(FAVORITES_URL, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!resp.ok) {
          const data = await resp.json().catch(() => null);
          throw new Error(
            (data && (data.error || JSON.stringify(data))) ||
              `Failed to load favorites (${resp.status})`
          );
        }

        const data = await resp.json();
        // Simple ModelViewSet list = array
        const list: FavoriteRouteStopItem[] = Array.isArray(data)
          ? data
          : Array.isArray((data as any).results)
          ? (data as any).results
          : data;

        setRouteStopFavorites(list);
      } catch (err: any) {
        console.error("Failed to load FavoriteRouteStop list:", err);
        setRouteStopFavError(
          err.message || "Failed to load route stop favorites."
        );
      } finally {
        setRouteStopFavLoading(false);
      }
    }

    loadRouteStopFavorites();
  }, [token]);

  function toggleBusLine(line: BusLine) {
    const key = `${line.lineName}-${line.directionId}`;
    setExpandedLineKey((prev) => (prev === key ? null : key));
  }

  // Function for stop search
  async function handleStopSearch(e: FormEvent<HTMLFormElement>) {
    // Prevent the browser from normal HTML page reload
    e.preventDefault();
    setError(null);

    // If no stop was entered
    if (!stop) {
      setError("Please enter a stop to look up!");
      return;
    }

    // set loading state
    setLoading(true);

    try {
      // Build URL with ?q=stop
      const url = `${STOP_SEARCH_URL}?q=${encodeURIComponent(stop)}`;

      const response = await fetch(url, {
        method: "GET",
      });

      if (!response.ok) {
        const message =
          response.status === 401 ? "Invalid stop search" : "Search failed";
        throw new Error(message);
      }

      const data = await response.json();
      setStops(data.stops ?? []);
      setTrips([]);
      console.log("Stop search result:", data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to search for stop.");
    } finally {
      setLoading(false);
    }
  }

  // Handle full trip search by stop names
  async function handleFullTripSearch(e: FormEvent<HTMLFormElement>) {
    // Prevent the browser from normal HTML page reload
    e.preventDefault();
    setError(null);

    // Basic validation
    if (!origin.trim() || !destination.trim()) {
      setError("Please enter both origin and destination stop names.");
      return;
    }

    // Set loading state
    setLoading(true);

    try {
      // Build URL with origin and destination names
      const url = `${FULL_TRIP_SEARCH_URL}?origin=${encodeURIComponent(
        origin.trim()
      )}&destination=${encodeURIComponent(destination.trim())}`;

      // Send GET request to backend
      const response = await fetch(url, {
        method: "GET",
      });

      // Check if response is OK
      if (!response.ok) {
        // Try to read error message from backend
        const data = await response.json().catch(() => null);
        const message =
          (data && data.error) ||
          `Full trip search failed with status ${response.status}`;
        throw new Error(message);
      }

      // Parse JSON response
      const data = await response.json();

      // Backend returns --> origin, destination, trips
      setMatchedOrigin(data.origin ?? null);
      setMatchedDestination(data.destination ?? null);
      setTrips(data.trips ?? []);

      console.log("Full trip search result:", data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to search full trip.");
      setMatchedOrigin(null);
      setMatchedDestination(null);
      setTrips([]);
    } finally {
      // Reset loading state
      setLoading(false);
    }
  }

  // Save a FavoriteRouteStop in user_service for a given line (using first stop)
  async function saveRouteStopFavoriteForLine(line: BusLine) {
    if (!token) return;
    if (!line.stops || line.stops.length === 0) {
      console.warn("Line has no stops, cannot save FavoriteRouteStop");
      return;
    }

    // Use the first stop as representative for this line alert
    const firstStop = line.stops[0];

    const payload = buildFavoriteRouteStopPayload(line, firstStop, {
      // Example: only morning commute on weekdays
      windowStart: "07:00:00",
      windowEnd: "09:00:00",
      daysOfWeek: [0, 1, 2, 3, 4], // Monday–Friday
    });

    try {
      const resp = await fetch(FAVORITES_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => null);
        throw new Error(
          (data && (data.error || JSON.stringify(data))) ||
            `Failed to save favorite (${resp.status})`
        );
      }

      const data = await resp.json();
      console.log("Saved FavoriteRouteStop:", data);

      const created = data as FavoriteRouteStopItem;
      setRouteStopFavorites((prev) => [...prev, created]);
    } catch (err: any) {
      console.error("Failed to save FavoriteRouteStop", err);
    }
  }

  // Remove (delete) a FavoriteRouteStop for a given line (first matching)
  async function removeRouteStopFavoriteForLine(line: BusLine) {
    if (!token) return;

    const lineKey = getBusLineKey(line);
    const existing = routeStopFavorites.find(
      (fav) => getFavoriteKeyFromFavoriteRouteStop(fav) === lineKey
    );
    if (!existing) return;

    try {
      const resp = await fetch(`${FAVORITES_URL}${existing.id}/`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => null);
        throw new Error(
          (data && (data.error || JSON.stringify(data))) ||
            `Failed to remove favorite (${resp.status})`
        );
      }

      setRouteStopFavorites((prev) =>
        prev.filter((fav) => fav.id !== existing.id)
      );
    } catch (err: any) {
      console.error("Failed to remove FavoriteRouteStop", err);
    }
  }

  // Wait for react hydration to asure safe logins
  if (!isHydrated) {
    return <p>Loading...</p>;
  }

  // If no token found, navigate to login page
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div>
      <h1>User page</h1>
      <p>You are logged in</p>

      {/* Stop search */}
      <div>
        <form onSubmit={handleStopSearch}>
          <div>
            <label>
              Enter Stop
              <input
                type="text"
                value={stop}
                autoComplete="stop"
                onChange={(e) => setStop(e.target.value)}
                disabled={loading}
              />
            </label>
          </div>

          {error && <p style={{ color: "red" }}>{error}</p>}

          <button type="submit">Search stop</button>
        </form>
        {/* Stop search list */}
        {stops.length > 0 && (
          <div>
            <h3>Stops</h3>
            <ul>
              {stops.map((s) => (
                <li key={s.extId}>{s.name}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Trip search form */}
      <div>
        <form onSubmit={handleFullTripSearch}>
          <div>
            <label>
              Enter trip origin
              <input
                type="text"
                value={origin}
                autoComplete="origin"
                onChange={(e) => setOrigin(e.target.value)}
                disabled={loading}
              />
            </label>
          </div>
          <div>
            <label>
              Enter trip destination
              <input
                type="text"
                value={destination}
                autoComplete="destination"
                onChange={(e) => setDestination(e.target.value)}
                disabled={loading}
              />
            </label>
          </div>

          {error && <p style={{ color: "red" }}>{error}</p>}

          <button type="submit">Search trip</button>
        </form>

        {/* Matched origin/destination stops */}
        {(matchedOrigin || matchedDestination) && (
          <div>
            <h3>Matched stops</h3>
            {matchedOrigin && (
              <p>
                <strong>Origin:</strong> {matchedOrigin.name}{" "}
                <FavoriteToggle
                  kind="stop"
                  targetId={matchedOrigin.extId}
                  ariaLabelWhenOff="Save origin stop as favorite"
                  ariaLabelWhenOn="Remove origin stop from favorites"
                  metadata={{ stopName: matchedOrigin.name }}
                />
              </p>
            )}
            {matchedDestination && (
              <p>
                <strong>Destination:</strong> {matchedDestination.name}{" "}
                <FavoriteToggle
                  kind="stop"
                  targetId={matchedDestination.extId}
                  ariaLabelWhenOff="Save destination stop as favorite"
                  ariaLabelWhenOn="Remove destination stop from favorites"
                  metadata={{ stopName: matchedDestination.name }}
                />
              </p>
            )}
          </div>
        )}
      </div>

      {/* Trip search list */}
      {trips.length > 0 && (
        <div>
          <h3>Trips</h3>
          <ul>
            {trips.map((t, index) => {
              const tripKey = buildTripFavoriteKey(t);
              return (
                <li key={index}>
                  <div>
                    <strong>
                      Line: {t.lineName} - {t.originName} → {t.destinationName}
                    </strong>{" "}
                    <FavoriteToggle
                      kind="trip"
                      targetId={tripKey}
                      ariaLabelWhenOff="Save trip as favorite"
                      ariaLabelWhenOn="Remove trip from favorites"
                      metadata={{
                        originName: t.originName ?? "",
                        destinationName: t.destinationName ?? "",
                      }}
                    />
                  </div>

                  <div>
                    {t.totalDurationMinutes != null && (
                      <span>Total duration: {t.totalDurationMinutes} min</span>
                    )}
                    {t.numStops != null && <span> · {t.numStops} stops</span>}
                  </div>

                  {t.mlPredictedDelaySeconds != null && (
                    <div>
                      Total delay predicted:{" "}
                      {formatDelaySeconds(t.mlPredictedDelaySeconds)}
                    </div>
                  )}

                  {/* Step-by-step legs: WALK / Bus A→B / Change bus B→C */}
                  {t.legs && t.legs.length > 0 && (
                    <div style={{ marginTop: "0.5rem" }}>
                      <h4>Steps</h4>
                      <ol style={{ paddingLeft: "1.25rem" }}>
                        {t.legs.map((leg, legIndex) => {
                          const isBus = leg.mode === "bus";
                          const priorLegs = t.legs!.slice(0, legIndex);
                          const isFirstBus =
                            isBus && priorLegs.every((l) => l.mode !== "bus");

                          const labelPrefix = isBus
                            ? isFirstBus
                              ? "Take bus"
                              : "Change to bus"
                            : leg.mode === "walk"
                            ? "Walk"
                            : "Step";

                          return (
                            <li key={legIndex} style={{ marginBottom: "0.5rem" }}>
                              <div>
                                <strong>
                                  {labelPrefix}
                                  {isBus && leg.lineName ? ` ${leg.lineName}` : ""}:
                                </strong>{" "}
                                {leg.originName} → {leg.destinationName}
                              </div>
                              <div>
                                {leg.originTime} → {leg.destinationTime}
                              </div>

                              {isBus && leg.mlPredictedDelaySeconds != null && (
                                <div>
                                  {renderPredictedDelayLabel(
                                    leg.mlPredictedDelaySeconds,
                                    leg.mlIsLate,
                                    leg.mlConfidenceScore
                                  )}
                                </div>
                              )}

                              {/* Fallback: historical delay only */}
                              {isBus &&
                                leg.mlPredictedDelaySeconds == null &&
                                leg.histAvgDelaySeconds != null && (
                                  <div style={{ color: "#555" }}>
                                    Historical avg delay:{" "}
                                    {formatDelaySeconds(
                                      Math.round(
                                        Math.abs(leg.histAvgDelaySeconds)
                                      )
                                    )}
                                  </div>
                                )}
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  )}

                  {t.originTime && t.destinationTime && (
                    <div>
                      Stop time: {t.originTime} → {t.destinationTime}
                    </div>
                  )}
                  {t.originDate && t.destinationDate && (
                    <div>
                      Origin date: {t.originDate}
                      <br />
                      <br />
                      <br />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Overview of all saved favourites */}
      <div style={{ marginTop: "2rem" }}>
        <MyFavorites />
      </div>

      {/* Route/stop alerts from user_service */}
      <div style={{ marginTop: "2rem" }}>
        <h3>My route alerts</h3>

        {routeStopFavLoading && <p>Loading route alerts…</p>}
        {routeStopFavError && (
          <p style={{ color: "red" }}>{routeStopFavError}</p>
        )}

        {!routeStopFavLoading &&
          !routeStopFavError &&
          routeStopFavorites.length === 0 && (
            <p>You have not saved any route alerts yet.</p>
          )}

        {routeStopFavorites.length > 0 && (
          <ul>
            {routeStopFavorites.map((fav) => {
              const daysLabels = formatDaysOfWeek(fav.days_of_week);
              const windowLabel = `${fav.window_start.slice(
                0,
                5
              )}–${fav.window_end.slice(0, 5)}`;

              return (
                <li key={fav.id}>
                  Line {fav.route_short_name}{" "}
                  {fav.direction_name ? `– ${fav.direction_name}` : ""} at{" "}
                  <strong>{fav.stop_name}</strong> · {windowLabel} ·{" "}
                  {daysLabels}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Bus lines table */}
      <div style={{ marginTop: "2rem" }}>
        <h3>SL bus lines overview</h3>
        {busLinesError && (
          <p style={{ color: "red" }}>Bus lines error: {busLinesError}</p>
        )}

        {busLines.length > 0 ? (
          <table
            style={{
              borderCollapse: "collapse",
              width: "100%",
              marginTop: "0.5rem",
            }}
          >
            <thead>
              <tr>
                <th
                  style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}
                >
                  Line
                </th>
                <th
                  style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}
                >
                  Headsign
                </th>
                <th
                  style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}
                >
                  Origin → Destination
                </th>
                <th
                  style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}
                >
                  Hist. avg delay
                </th>
                <th
                  style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}
                >
                  Favorite
                </th>
              </tr>
            </thead>
            <tbody>
              {busLines.map((line) => {
                const key = `${line.lineName}-${line.directionId}`;
                const isExpanded = expandedLineKey === key;

                let histLabel = "n/a";
                if (line.histAvgDelaySeconds != null) {
                  const abs = Math.abs(line.histAvgDelaySeconds);
                  if (abs <= 5) {
                    histLabel = "on time";
                  } else {
                    const formatted = formatDelaySeconds(abs);
                    histLabel =
                      line.histAvgDelaySeconds > 0
                        ? `${formatted} late`
                        : `${formatted} early`;
                  }
                }

                // headsign text, if headsign is not found --> destinationStopName
                const headsignText =
                  (line.headsign && line.headsign.trim().length > 0
                    ? line.headsign
                    : line.destinationStopName) ?? "—";

                // Check if this line already has a FavoriteRouteStop
                const lineKey = getBusLineKey(line);
                const existingFav = routeStopFavorites.find(
                  (fav) =>
                    getFavoriteKeyFromFavoriteRouteStop(fav) === lineKey
                );
                const isFavorite = !!existingFav;

                return (
                  <tr
                    key={key}
                    onClick={() => toggleBusLine(line)}
                    style={{
                      cursor: "pointer",
                      backgroundColor: isExpanded ? "#f5f5f5" : "transparent",
                    }}
                  >
                    {/* Line */}
                    <td style={{ padding: "0.25rem 0.5rem" }}>
                      {line.lineName}
                    </td>

                    {/* Headsign */}
                    <td style={{ padding: "0.25rem 0.5rem" }}>
                      {headsignText}
                    </td>

                    {/* Origin → Destination + expandable stop list */}
                    <td style={{ padding: "0.25rem 0.5rem" }}>
                      {line.originStopName} → {line.destinationStopName}
                      {/* show number of stops as inline info */}
                      <span style={{ marginLeft: "0.3rem", color: "#555" }}>
                        · {line.numStops} stops
                      </span>

                      {isExpanded && line.stops.length > 0 && (
                        <div
                          style={{
                            marginTop: "0.5rem",
                            maxHeight: "200px",
                            overflowY: "auto",
                            borderTop: "1px solid #ddd",
                            paddingTop: "0.25rem",
                          }}
                        >
                          <strong>Stops:</strong>
                          <ol
                            style={{
                              margin: 0,
                              paddingLeft: "1.25rem",
                              fontSize: "0.9rem",
                            }}
                          >
                            {line.stops.map((s) => (
                              <li
                                key={`${s.stopId}-${s.stopSequence}`}
                                style={{ marginBottom: "0.1rem" }}
                              >
                                {s.stopName}
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </td>

                    {/* Hist. avg delay */}
                    <td style={{ padding: "0.25rem 0.5rem" }}>{histLabel}</td>
                    <td style={{ padding: "0.25rem 0.5rem" }}>
                      {/* Star now toggles FavoriteRouteStop for the whole line */}
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation(); // don't collapse row
                          if (isFavorite) {
                            void removeRouteStopFavoriteForLine(line);
                          } else {
                            void saveRouteStopFavoriteForLine(line);
                          }
                        }}
                        aria-pressed={isFavorite}
                        aria-label={
                          isFavorite
                            ? "Remove route alert"
                            : "Save route alert"
                        }
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          fontSize: "1.1rem",
                        }}
                      >
                        {isFavorite ? "★" : "☆"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          !busLinesError && <p>Loading bus lines…</p>
        )}
      </div>

      <button onClick={logout}>Log out</button>
    </div>
  );
}
