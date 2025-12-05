// Imports
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import type { Route } from "../../.react-router/types/app/+types/root";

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
}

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
};

type BusStop = {
  stopSequence: number;
  stopId: string;
  stopName: string;
};

type BusLine = {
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

// ResRobot URLs
const API_BASE_URL = "http://127.0.0.1:8002/api/travel-planner";
const STOP_SEARCH_URL = `${API_BASE_URL}/stops/search/`;
const TRIP_SEARCH_URL = `${API_BASE_URL}/trips/search/`;
const FULL_TRIP_SEARCH_URL = `${API_BASE_URL}/full-trip/search/`;
const BUS_LINES_URL = `${API_BASE_URL}/bus-lines/`;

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
  const [matchedDestination, setMatchedDestination] = useState<Stop | null>(null);

  // Bus lines table state
  const [busLines, setBusLines] = useState<BusLine[]>([]);
  const [busLinesError, setBusLinesError] = useState<string | null>(null);
  const [expandedLineKey, setExpandedLineKey] = useState<string | null>(null);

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
        {stops.length >> 0 && (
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
                <strong>Origin:</strong> {matchedOrigin.name}
              </p>
            )}
            {matchedDestination && (
              <p>
                <strong>Destination:</strong> {matchedDestination.name}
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
            {trips.map((t, index) => (
              <li key={index}>
                <strong>
                  {t.originName} → {t.destinationName}
                </strong>
                <div>
                  {t.totalDurationMinutes != null && (
                    <span>{t.totalDurationMinutes} min</span>
                  )}
                  {t.numStops != null && <span> · {t.numStops} stops</span>}
                  {t.lineName && <span> · Line {t.lineName}</span>}
                </div>

                {/* historical average delay with early/late/on-time */}
                {t.histAvgDelaySeconds != null ? (
                  (() => {
                    const raw = t.histAvgDelaySeconds;
                    const abs = Math.abs(raw);
                    const THRESHOLD_SECONDS = 5; // within 5 s -> "on time"

                    if (abs <= THRESHOLD_SECONDS) {
                      return (
                        <div style={{ color: "gray" }}>
                          Expected to arrive on time
                        </div>
                      );
                    }

                    const formatted = formatDelaySeconds(abs);

                    if (raw > 0) {
                      // Late
                      return (
                        <div style={{ color: "red" }}>
                          Expected delay (historical avg): {formatted} late.
                        </div>
                      );
                    } else {
                      // Early
                      return (
                        <div style={{ color: "green" }}>
                          Expected to arrive {formatted} early (historical avg).
                        </div>
                      );
                    }
                  })()
                ) : (
                  <div style={{ color: "gray" }}>
                    Historical delay is not available for this trip
                  </div>
                )}

                {/* ground_truth label/value for this hour */}
                {t.groundTruthDelay != null &&
                  (() => {
                    const raw = t.groundTruthDelay;
                    const abs = Math.abs(raw);
                    const THRESHOLD_SECONDS_GT = 5; // same threshold

                    if (abs <= THRESHOLD_SECONDS_GT) {
                      return (
                        <div style={{ color: "gray" }}>
                          Recorded delay for this hour: on time
                        </div>
                      );
                    }

                    const formatted = formatDelaySeconds(abs);

                    if (raw > 0) {
                      return (
                        <div style={{ color: "purple" }}>
                          Recorded delay for this hour: {formatted} late.
                        </div>
                      );
                    } else {
                      return (
                        <div style={{ color: "purple" }}>
                          Recorded delay for this hour: {formatted} early.
                        </div>
                      );
                    }
                  })()}

                {/* ML predicted delay */}
                {t.mlPredictedDelaySeconds != null &&
                  (() => {
                    const raw = t.mlPredictedDelaySeconds;
                    const abs = Math.abs(raw);
                    const THRESHOLD_SECONDS_ML = 5;

                    let text: string;
                    if (abs <= THRESHOLD_SECONDS_ML) {
                      text = "on time";
                    } else {
                      const formatted = formatDelaySeconds(abs);
                      if (raw > 0) {
                        text = `${formatted} late`;
                      } else {
                        text = `${formatted} early`;
                      }
                    }

                    const labelPrefix =
                      t.mlIsLate === 1
                        ? "ML prediction: likely late – "
                        : t.mlIsLate === 0
                        ? "ML prediction: likely on time – "
                        : "ML predicted delay: ";

                    return (
                      <div style={{ color: "#0066cc" }}>
                        {labelPrefix}
                        {text}
                        {t.mlConfidenceScore && (
                          <span> · confidence: {t.mlConfidenceScore}</span>
                        )}
                      </div>
                    );
                  })()}

                {t.originTime && t.destinationTime && (
                  <div>
                    {t.originTime} → {t.destinationTime}
                  </div>
                )}
                {t.originDate && t.destinationDate && (
                  <div>
                    {t.originDate} → {t.destinationDate}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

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
                    <td style={{ padding: "0.25rem 0.5rem" }}>{headsignText}</td>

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
