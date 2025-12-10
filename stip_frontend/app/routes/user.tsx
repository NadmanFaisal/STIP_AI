import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import type { Route } from "../../.react-router/types/app/+types/root";
import { Button, Card, Input } from "~/components/ui";
import { FiMapPin, FiClock, FiArrowRight, FiAlertCircle } from "react-icons/fi";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "STIP - Trip Planner" },
    {
      name: "description",
      content: "STIP - Plan your trips and check departures",
    },
  ];
}

type Stop = {
  extId: string;
  name: string;
};

type TripLeg = {
  type: string | null;
  mode: string | null;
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

function formatDelaySeconds(seconds: number): string {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;

  if (minutes === 0) return `${secs} second${secs === 1 ? "" : "s"}`;
  if (secs === 0) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  return `${minutes} min ${secs} sec`;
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
      text = `Estimated arrival: ${formatted} early)`;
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
      {confidenceFragment && (
        <span> · {confidenceFragment}</span>
      )}
    </>
  );
}

const API_BASE_URL = "http://127.0.0.1:8002/api/travel-planner";
const FULL_TRIP_SEARCH_URL = `${API_BASE_URL}/full-trip/search/`;
const BUS_LINES_URL = `${API_BASE_URL}/bus-lines/`;

export default function UserPage() {
  const auth = useAuth();
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [matchedOrigin, setMatchedOrigin] = useState<Stop | null>(null);
  const [matchedDestination, setMatchedDestination] = useState<Stop | null>(null);

  const token = auth?.token;
  const logout = auth?.logout;
  const isHydrated = auth?.isHydrated ?? false;

  const [busLines, setBusLines] = useState<BusLine[]>([]);
  const [busLinesError, setBusLinesError] = useState<string | null>(null);
  const [expandedLineKey, setExpandedLineKey] = useState<string | null>(null);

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
        setBusLines(data.busLines ?? []);
      } catch (err: any) {
        setBusLinesError(err.message || "Failed to load bus lines.");
      }
    }

    fetchBusLines();
  }, []);

  function toggleBusLine(line: BusLine) {
    const key = `${line.lineName}-${line.directionId}`;
    setExpandedLineKey((prev) => (prev === key ? null : key));
  }

  async function handleFullTripSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!origin.trim() || !destination.trim()) {
      setError("Please enter both origin and destination stops.");
      return;
    }

    setLoading(true);

    try {
      const url = `${FULL_TRIP_SEARCH_URL}?origin=${encodeURIComponent(
        origin.trim()
      )}&destination=${encodeURIComponent(destination.trim())}`;

      const response = await fetch(url, { method: "GET" });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          data?.error || "Failed to find trips. Please check your stops and try again."
        );
      }

      const data = await response.json();
      setMatchedOrigin(data.origin ?? null);
      setMatchedDestination(data.destination ?? null);
      setTrips(data.trips ?? []);
    } catch (err: any) {
      setError(err.message || "Failed to search. Please try again.");
      setMatchedOrigin(null);
      setMatchedDestination(null);
      setTrips([]);
    } finally {
      setLoading(false);
    }
  }

  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-blue-600">Trip Planner</h1>
          <p className="text-gray-500 mt-1">
            Plan your journey with real-time delay predictions
          </p>
        </div>

        <Card padding="lg" className="mb-8">
          <form onSubmit={handleFullTripSearch} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <FiMapPin className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  placeholder="From (e.g., Centralstationen)"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  disabled={loading}
                  className="w-full bg-gray-100 border border-gray-200 rounded-lg pl-10 pr-4 py-3 text-gray-900 placeholder-gray-400 
                    focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                    disabled:opacity-50"
                />
              </div>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <FiMapPin className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  placeholder="To (e.g., Kungsportsplatsen)"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  disabled={loading}
                  className="w-full bg-gray-100 border border-gray-200 rounded-lg pl-10 pr-4 py-3 text-gray-900 placeholder-gray-400 
                    focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                    disabled:opacity-50"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                <FiAlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={loading}
              leftIcon={<FiArrowRight className="w-4 h-4" />}
            >
              Search Trips
            </Button>
          </form>
        </Card>

        {(matchedOrigin || matchedDestination) && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-xl">
            <p className="text-sm text-blue-700">
              <span className="font-medium">Route:</span>{" "}
              {matchedOrigin?.name || origin} → {matchedDestination?.name || destination}
            </p>
          </div>
        )}

        {trips.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-700">
              {trips.length} trip{trips.length !== 1 ? "s" : ""} found
            </h2>

            {trips.map((trip, index) => {
              const delaySeconds = trip.histAvgDelaySeconds;
              const THRESHOLD = 5;

              let delayText = "On time";
              let delayColor = "text-gray-500";

              if (delaySeconds !== null) {
                if (Math.abs(delaySeconds) <= THRESHOLD) {
                  delayColor = "text-gray-500";
                } else if (delaySeconds > 0) {
                  delayText = `~${formatDelaySeconds(delaySeconds)} late`;
                  delayColor = "text-red-600";
                } else {
                  delayText = `~${formatDelaySeconds(Math.abs(delaySeconds))} early`;
                  delayColor = "text-green-600";
                }
              }

              return (
                <Card key={index} padding="lg">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-lg font-semibold text-gray-800">
                          {trip.originTime}
                        </span>
                        <FiArrowRight className="text-gray-400" />
                        <span className="text-lg font-semibold text-gray-800">
                          {trip.destinationTime}
                        </span>
                        {trip.lineName && (
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                            Line {trip.lineName}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">
                        {trip.originName} → {trip.destinationName}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        {trip.totalDurationMinutes !== null && (
                          <span className="flex items-center gap-1">
                            <FiClock className="w-4 h-4" />
                            {trip.totalDurationMinutes} min
                          </span>
                        )}
                        {trip.numStops !== null && (
                          <span>{trip.numStops} stops</span>
                        )}
                      </div>

                      {trip.legs && trip.legs.length > 0 && (
                        <div className="mt-4 space-y-2">
                          <p className="text-sm font-medium text-gray-700">
                            Steps
                          </p>
                          <ol className="text-sm pl-5 space-y-2">
                            {trip.legs.map((leg, legIndex) => {
                              const isBus = leg.mode === "bus";
                              const priorLegs = trip.legs!.slice(0, legIndex);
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
                                <li key={legIndex}>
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

                                  {isBus &&
                                    leg.mlPredictedDelaySeconds != null && (
                                      <div className="text-blue-700">
                                        {renderPredictedDelayLabel(
                                          leg.mlPredictedDelaySeconds,
                                          leg.mlIsLate,
                                          leg.mlConfidenceScore
                                        )}
                                      </div>
                                    )}

                                  {isBus &&
                                    leg.mlPredictedDelaySeconds == null &&
                                    leg.histAvgDelaySeconds != null && (
                                      <div className="text-gray-500">
                                        Historical avg delay:{" "}
                                        {formatDelaySeconds(
                                          Math.round(
                                            Math.abs(
                                              leg.histAvgDelaySeconds
                                            )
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
                    </div>

                    <div className="flex flex-col items-end">
                      <span className={`text-sm font-medium ${delayColor}`}>
                        {delayText}
                      </span>
                      {trip.originDate && (
                        <span className="text-xs text-gray-400 mt-1">
                          {trip.originDate}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {!loading && trips.length === 0 && (matchedOrigin || matchedDestination) && (
          <Card padding="lg" className="text-center">
            <FiMapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No trips found for this route</p>
            <p className="text-sm text-gray-400 mt-1">Try different stops</p>
          </Card>
        )}

        <div className="mt-10">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">SL Bus Lines Overview</h2>

          {busLinesError && (
            <p className="text-red-600 mb-2">{busLinesError}</p>
          )}

          {busLines.length > 0 ? (
            <div className="overflow-x-auto bg-white shadow rounded-lg border border-gray-200">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium text-gray-700">Line</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-700">Headsign</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-700">Route</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-700">Hist. Avg Delay</th>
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

                    const headsignText =
                      (line.headsign && line.headsign.trim().length > 0
                        ? line.headsign
                        : line.destinationStopName) ?? "—";

                    return (
                      <tr
                        key={key}
                        onClick={() => toggleBusLine(line)}
                        className={`cursor-pointer ${isExpanded ? "bg-gray-50" : ""}`}
                      >
                        <td className="px-4 py-2">{line.lineName}</td>
                        <td className="px-4 py-2">{headsignText}</td>
                        <td className="px-4 py-2">
                          {line.originStopName} → {line.destinationStopName}
                          <span className="ml-1 text-gray-500">
                            · {line.numStops} stops
                          </span>

                          {isExpanded && line.stops.length > 0 && (
                            <div className="mt-2 max-h-48 overflow-y-auto border-t border-gray-200 pt-2">
                              <strong>Stops:</strong>
                              <ol className="text-sm pl-4 space-y-1">
                                {line.stops.map((s) => (
                                  <li key={`${s.stopId}-${s.stopSequence}`}>
                                    {s.stopName}
                                  </li>
                                ))}
                              </ol>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-2">{histLabel}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            !busLinesError && <p className="text-gray-600">Loading bus lines…</p>
          )}
        </div>
      </div>
    </div>
  );
}
