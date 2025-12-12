// Imports
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import type { Route } from "../../.react-router/types/app/+types/root";
import {
  STOP_SEARCH_URL,
  FULL_TRIP_SEARCH_URL,
  BUS_LINES_URL,
  FAVORITES_URL,
} from "../config/api";
// Date picker imports
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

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
  lineId: string | null;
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

// FavoriteRouteStop/FavoriteTripSearch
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
  days_of_week: string[]; // ["MON","TUE",...]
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
  days_of_week: string[]; // ["MON","TUE",...]
};

// format a positive number of seconds into a user-readable string
function formatDelaySeconds(seconds: number): string {
  const total = Math.round(seconds); // 96.8 --> 97

  const minutes = Math.floor(total / 60); // 97 --> 1
  const secs = total % 60; // 97 --> 37

  if (minutes === 0) {
    // Only seconds
    return `${secs} second${secs === 1 ? "" : "s"}`;
  }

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

// Helpers to format Date --> API params
function formatDateForApi(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`; // YYYY-MM-DD
}
function formatTimeForApi(d: Date): string {
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`; // HH:mm
}

// Helper function to get current time/date
const today = new Date();
today.setHours(0, 0, 0, 0);

// day code for polling-service ("MON", ...)
const DAY_CODES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
function dayCodeFromDate(d: Date): string {
  return DAY_CODES[d.getDay()];
}

function clampTimeToDay(d: Date): Date {
  const x = new Date(d);
  if (x.getHours() < 0) x.setHours(0, 0, 0, 0);
  return x;
}

function addMinutesToTimeOnly(base: Date, minutesDelta: number): Date {
  const d = new Date(base);
  d.setMinutes(d.getMinutes() + minutesDelta);
  // clamp within 00:00..23:59 for time-only semantics
  const clamped = new Date(base);
  clamped.setHours(d.getHours(), d.getMinutes(), 0, 0);

  if (clamped.getHours() < 0) clamped.setHours(0, 0, 0, 0);
  if (clamped.getHours() > 23) clamped.setHours(23, 59, 0, 0);
  return clampTimeToDay(clamped);
}

function formatHHMMSS(d: Date): string {
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}:00`;
}

function normalizeStopName(s: string | null | undefined): string {
  if (!s) return "";
  // remove " (Stockholm kn)" etc for matching
  return s.split(" (")[0].trim().toLowerCase();
}

function stopNameMatches(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.startsWith(b) || b.startsWith(a)) return true;
  if (a.includes(b) || b.includes(a)) return true;
  return false;
}

function findStopIndex(stops: BusStop[], targetName: string): number {
  const target = normalizeStopName(targetName);
  return stops.findIndex((s) => stopNameMatches(normalizeStopName(s.stopName), target));
}

function chooseBestBusLineForTripSearch(
  busLines: BusLine[],
  trip: Trip | undefined,
  originName: string,
  destName: string
): { line?: BusLine; originIdx?: number; destIdx?: number } {
  if (!trip?.lineName) return {};
  const lineNameNorm = normalizeStopName(trip.lineName);

  const candidates = busLines.filter((l) => normalizeStopName(l.lineName) === lineNameNorm);
  if (candidates.length === 0) return {};

  // pick direction where origin stop appears before destination stop in that direction’s stop list
  for (const l of candidates) {
    const oIdx = findStopIndex(l.stops, originName);
    const dIdx = findStopIndex(l.stops, destName);
    if (oIdx >= 0 && dIdx >= 0 && oIdx < dIdx) {
      return { line: l, originIdx: oIdx, destIdx: dIdx };
    }
  }

  // fallback: any candidate that contains both
  for (const l of candidates) {
    const oIdx = findStopIndex(l.stops, originName);
    const dIdx = findStopIndex(l.stops, destName);
    if (oIdx >= 0 && dIdx >= 0) {
      return { line: l, originIdx: oIdx, destIdx: dIdx };
    }
  }

  // last fallback: first direction
  return { line: candidates[0] };
}

function buildTripSearchLabel(originName: string, destName: string): string {
  return `${originName} → ${destName}`;
}

function parseTripSearchLabel(label: string): { origin: string; destination: string } | null {
  if (!label.includes("→")) return null;
  const parts = label.split("→").map((p) => p.trim());
  if (parts.length < 2) return null;
  return { origin: parts[0], destination: parts.slice(1).join(" → ") };
}


export default function UserPage() {
  const { token, logout, isHydrated } = useAuth();
  // Form state for single stop search
  const [stop, setStop] = useState("");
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

  // Datepicker state (defaults to current time)
  const [time, setTime] = useState<Date>(new Date());

  // Favorites (stored as FavoriteRouteStop, displayed as "My favorite trip searches")
  const [tripSearchFavorites, setTripSearchFavorites] = useState<FavoriteRouteStopItem[]>([]);
  const [tripFavError, setTripFavError] = useState<string | null>(null);
  const [tripFavLoading, setTripFavLoading] = useState(false);

  // ---------- Stop search ----------
  async function performStopSearchByName(name: string) {
    const trimmed = name.trim();
    setError(null);

    if (!trimmed) {
      setError("Please enter a stop to look up!");
      return;
    }

    // set loading state
    setLoading(true);

    try {
      // Build URL with ?q=stop
      const url = `${STOP_SEARCH_URL}?q=${encodeURIComponent(trimmed)}`;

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

  // Trip search by origin/destination names (used by form + favorites)
  async function performFullTripSearchByNames(
    originName: string,
    destinationName: string
  ) {
    const originTrim = originName.trim();
    const destTrim = destinationName.trim();
    setError(null);

    if (!originTrim || !destTrim) {
      setError("Please enter both origin and destination stop names.");
      return;
    }

    // Make sure we have a date selected
    if (!time) {
      setError("Please select a date and time.");
      return;
    }

    const searchDate = formatDateForApi(time);
    const searchTime = formatTimeForApi(time);

    // Set loading state
    setLoading(true);

    try {
      // Build URL with origin, destination, and date/time
      const url = `${FULL_TRIP_SEARCH_URL}?origin=${encodeURIComponent(
      originTrim
    )}&destination=${encodeURIComponent(
      destTrim
    )}&date=${encodeURIComponent(searchDate)}&time=${encodeURIComponent(searchTime)}`;

      const response = await fetch(url, { method: "GET" });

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

    async function loadFavorites() {
      try {
        setTripFavLoading(true);
        setTripFavError(null);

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
              `Failed to load trip favorites (${resp.status})`
          );
        }

        const data = await resp.json();
        const list: FavoriteRouteStopItem[] = Array.isArray(data)
          ? data
          : Array.isArray((data as any).results)
          ? (data as any).results
          : data;

        setTripSearchFavorites(list);
      } catch (err: any) {
        console.error("Failed to load favorites:", err);
        setTripFavError(err.message || "Failed to load favorites.");
      } finally {
        setTripFavLoading(false);
      }
    }

    loadFavorites();
  }, [token]);

  function toggleBusLine(line: BusLine) {
    const key = `${line.lineName}-${line.directionId}`;
    setExpandedLineKey((prev) => (prev === key ? null : key));
  }

  // ---------- Save trip search as FavoriteRouteStop ----------
  function findFavoriteForCurrentTripSearch(): FavoriteRouteStopItem | undefined {
    if (!matchedOrigin || !matchedDestination) return undefined;

    const label = buildTripSearchLabel(matchedOrigin.name, matchedDestination.name).toLowerCase();
    return tripSearchFavorites.find((f) => String(f.route_long_name || "").toLowerCase() === label);
  }

  async function saveCurrentTripSearchFavorite() {
    if (!token || !matchedOrigin || !matchedDestination) return;

    // Choose a representative trip (first with a lineName, otherwise first)
    const bestTrip = trips.find((t) => t.lineName) ?? trips[0];

    const originName = matchedOrigin.name;
    const destName = matchedDestination.name;

    // Build time window & day-of-week from selected date/time
    const windowStartDate = addMinutesToTimeOnly(time, -15);
    const windowEndDate = addMinutesToTimeOnly(time, +60);

    const window_start = formatHHMMSS(windowStartDate);
    const window_end = formatHHMMSS(windowEndDate);
    const days_of_week = [dayCodeFromDate(time)];

    // Resolve route_id / direction_id / stop_id from busLines when possible
    const resolved = chooseBestBusLineForTripSearch(busLines, bestTrip, originName, destName);

    let route_id = String(resolved.line?.routeId ?? bestTrip?.lineId ?? bestTrip?.lineName ?? "");
    let route_short_name = String(resolved.line?.lineName ?? bestTrip?.lineName ?? "");
    let direction_id = Number(resolved.line?.directionId ?? 0);
    let direction_name = String(resolved.line?.headsign ?? "");

    let stop_id = 0;
    let stop_name = originName;

    if (resolved.line && typeof resolved.originIdx === "number" && resolved.originIdx >= 0) {
      const originStop = resolved.line.stops[resolved.originIdx];
      if (originStop) {
        const parsed = Number(originStop.stopId);
        stop_id = Number.isFinite(parsed) ? parsed : 0;
        stop_name = originStop.stopName ?? originName;
      }
    }

    // Store "origin → destination" in route_long_name (so we can list & re-search)
    const route_long_name = buildTripSearchLabel(originName, destName);

    const payload: FavoriteRouteStopPayload = {
      stop_id,
      stop_name,
      route_id,
      route_short_name,
      route_long_name,
      direction_id,
      direction_name,
      window_start,
      window_end,
      days_of_week,
    };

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
            `Failed to save trip favorite (${resp.status})`
        );
      }

      const created = (await resp.json()) as FavoriteRouteStopItem;

      setTripSearchFavorites((prev) => {
        // avoid duplicates if backend doesn’t enforce uniqueness
        const exists = prev.some((p) => p.id === created.id);
        return exists ? prev : [...prev, created];
      });
    } catch (err: any) {
      console.error("Failed to save trip favorite", err);
      setTripFavError(err.message || "Failed to save trip favorite.");
    }
  }

  async function removeCurrentTripSearchFavorite(fav: FavoriteRouteStopItem) {
    if (!token) return;

    try {
      const resp = await fetch(`${FAVORITES_URL}${fav.id}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => null);
        throw new Error((data && (data.error || JSON.stringify(data))) || `Failed to remove favorite (${resp.status})`);
      }

      setTripSearchFavorites((prev) => prev.filter((t) => t.id !== fav.id));
    } catch (err: any) {
      console.error("Failed to remove trip favorite", err);
      setTripFavError(err.message || "Failed to remove trip favorite.");
    }
  }

  const currentTripFavorite = findFavoriteForCurrentTripSearch();
  const isCurrentTripFavorite = !!currentTripFavorite;

  // Wait for react hydration to assure safe logins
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
        <form
          onSubmit={async (e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            await performStopSearchByName(stop);
          }}
        >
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

      {/* Date Picker for past/future trip search */}
      <div style={{ marginTop: "1rem", marginBottom: "1rem" }}>
        <label>
          Select departure date and time:
          <br />
          <DatePicker
            showTimeSelect
            timeIntervals={15}
            selected={time}
            onChange={(date: Date | null) => {
              if (date) setTime(date);
            }}
            timeFormat="HH:mm"
            dateFormat="yyyy-MM-dd HH:mm"
            minDate={today}
          />
        </label>
      </div>

      {/* Trip search form */}
      <div>
        <form
          onSubmit={async (e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            await performFullTripSearchByNames(origin, destination);
          }}
        >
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

        {/* Matched origin/destination stops + Save button */}
        {(matchedOrigin || matchedDestination) && (
          <div>
            <h3>Matched stops</h3>
            {matchedOrigin && (
              <p>
                <strong>Origin:</strong> {matchedOrigin.name}{" "}
              </p>
            )}
            {matchedDestination && (
              <p>
                <strong>Destination:</strong> {matchedDestination.name}{" "}
              </p>
            )}

            {/* Button for saving current trip search */}
            {matchedOrigin && matchedDestination && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    if (isCurrentTripFavorite && currentTripFavorite) {
                      void removeCurrentTripSearchFavorite(currentTripFavorite);
                    } else {
                      void saveCurrentTripSearchFavorite();
                    }
                  }}
                  aria-pressed={isCurrentTripFavorite}
                  style={{
                    marginTop: "0.5rem",
                    background: "none",
                    border: "1px solid #ccc",
                    borderRadius: "4px",
                    padding: "0.25rem 0.5rem",
                    cursor: "pointer",
                  }}
                >
                  {isCurrentTripFavorite
                    ? "★ Saved trip search"
                    : "☆ Save this trip search"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Trip search list */}
      {trips.length > 0 && (
        <div>
          <h3>Trips</h3>
          <ul>
            {trips.map((t, index) => (
              <li key={index}>
                <div>
                  <strong>
                    Line: {t.lineName} - {t.originName} → {t.destinationName}
                  </strong>
                </div>

                <div>
                  {t.totalDurationMinutes != null && <span>Total duration: {t.totalDurationMinutes} min</span>}
                  {t.numStops != null && <span> · {t.numStops} stops</span>}
                </div>

                {t.mlPredictedDelaySeconds != null && (
                  <div>Total delay predicted: {formatDelaySeconds(t.mlPredictedDelaySeconds)}</div>
                )}

                {t.legs && t.legs.length > 0 && (
                  <div style={{ marginTop: "0.5rem" }}>
                    <h4>Steps</h4>
                    <ol style={{ paddingLeft: "1.25rem" }}>
                      {t.legs.map((leg, legIndex) => {
                        const isBus = leg.mode === "bus";
                        const priorLegs = t.legs!.slice(0, legIndex);
                        const isFirstBus = isBus && priorLegs.every((l) => l.mode !== "bus");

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

                            {isBus && leg.mlPredictedDelaySeconds == null && leg.histAvgDelaySeconds != null && (
                              <div style={{ color: "#555" }}>
                                Historical avg delay: {formatDelaySeconds(Math.round(Math.abs(leg.histAvgDelaySeconds)))}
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
            ))}
          </ul>
        </div>
      )}

      {/* Favorite trip searches (stored as FavoriteRouteStop) */}
      <div style={{ marginTop: "2rem" }}>
        <h3>My favorite trip searches</h3>
        {tripFavLoading && <p>Loading favorite trips…</p>}
        {tripFavError && <p style={{ color: "red" }}>{tripFavError}</p>}

        {!tripFavLoading && !tripFavError && tripSearchFavorites.length === 0 && (
          <p>You have not saved any trip searches yet.</p>
        )}

        {tripSearchFavorites.length > 0 && (
          <ul>
            {tripSearchFavorites.map((fav) => {
              const label = fav.route_long_name || `${fav.stop_name}`;
              const parsed = parseTripSearchLabel(label);

              return (
                <li key={fav.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (parsed) {
                        setOrigin(parsed.origin);
                        setDestination(parsed.destination);
                        void performFullTripSearchByNames(parsed.origin, parsed.destination);
                      }
                    }}
                    disabled={!parsed}
                    style={{
                      marginRight: "0.5rem",
                      padding: "0.1rem 0.4rem",
                      borderRadius: "4px",
                      border: "1px solid #ccc",
                      cursor: parsed ? "pointer" : "default",
                      fontSize: "0.8rem",
                      opacity: parsed ? 1 : 0.5,
                    }}
                  >
                    Search
                  </button>

                  {label}
                  {fav.route_short_name ? <span> · Line {fav.route_short_name}</span> : null}

                  <button
                    type="button"
                    onClick={() => void removeCurrentTripSearchFavorite(fav)}
                    style={{
                      marginLeft: "0.25rem",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                    }}
                    aria-label="Remove trip search favorite"
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Bus lines overview (read-only) */}
      <div style={{ marginTop: "2rem" }}>
        <h3>SL bus lines overview</h3>
        {busLinesError && <p style={{ color: "red" }}>Bus lines error: {busLinesError}</p>}

        {busLines.length > 0 ? (
          <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "0.5rem" }}>
            <thead>
              <tr>
                <th style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}>Line</th>
                <th style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}>Headsign</th>
                <th style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}>Origin → Destination</th>
                <th style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}>Hist. avg delay</th>
              </tr>
            </thead>
            <tbody>
              {busLines.map((line) => {
                const key = `${line.lineName}-${line.directionId}`;
                const isExpanded = expandedLineKey === key;

                let histLabel = "Insufficient data";
                if (line.histAvgDelaySeconds != null) {
                  const abs = Math.abs(line.histAvgDelaySeconds);
                  if (abs <= 5) {
                    histLabel = "on time";
                  } else {
                    const formatted = formatDelaySeconds(abs);
                    histLabel = line.histAvgDelaySeconds > 0 ? `${formatted} late` : `${formatted} early`;
                  }
                }

                const headsignText =
                  (line.headsign && line.headsign.trim().length > 0 ? line.headsign : line.destinationStopName) ?? "—";

                return (
                  <tr
                    key={key}
                    onClick={() => toggleBusLine(line)}
                    style={{
                      cursor: "pointer",
                      backgroundColor: isExpanded ? "#f5f5f5" : "transparent",
                    }}
                  >
                    <td style={{ padding: "0.25rem 0.5rem" }}>{line.lineName}</td>
                    <td style={{ padding: "0.25rem 0.5rem" }}>{headsignText}</td>
                    <td style={{ padding: "0.25rem 0.5rem" }}>
                      {line.originStopName} → {line.destinationStopName}
                      <span style={{ marginLeft: "0.3rem", color: "#555" }}>· {line.numStops} stops</span>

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
                          <ol style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.9rem" }}>
                            {line.stops.map((s) => (
                              <li key={`${s.stopId}-${s.stopSequence}`} style={{ marginBottom: "0.1rem" }}>
                                {s.stopName}
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </td>

                    {/* Hist. avg delay */}
                    <td style={{ padding: "0.25rem 0.5rem" }}>{histLabel}</td>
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
