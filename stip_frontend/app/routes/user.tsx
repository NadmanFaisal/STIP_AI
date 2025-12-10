import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useState } from "react";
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
};

function formatDelaySeconds(seconds: number): string {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;

  if (minutes === 0) return `${secs} second${secs === 1 ? "" : "s"}`;
  if (secs === 0) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  return `${minutes} min ${secs} sec`;
}

const API_BASE_URL = "http://127.0.0.1:8002/api/travel-planner";
const FULL_TRIP_SEARCH_URL = `${API_BASE_URL}/full-trip/search/`;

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
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-blue-600">Trip Planner</h1>
          <p className="text-gray-500 mt-1">
            Plan your journey with real-time delay predictions
          </p>
        </div>

        {/* Search Card */}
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

        {/* Matched Stops */}
        {(matchedOrigin || matchedDestination) && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-xl">
            <p className="text-sm text-blue-700">
              <span className="font-medium">Route:</span>{" "}
              {matchedOrigin?.name || origin} → {matchedDestination?.name || destination}
            </p>
          </div>
        )}

        {/* Trip Results */}
        {trips.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-700">
              {trips.length} trip{trips.length !== 1 ? "s" : ""} found
            </h2>

            {trips.map((trip, index) => {
              const delaySeconds = trip.histAvgDelaySeconds;
              const THRESHOLD = 5;

              let delayStatus: "on-time" | "late" | "early" = "on-time";
              let delayText = "On time";
              let delayColor = "text-gray-500";

              if (delaySeconds !== null) {
                if (Math.abs(delaySeconds) <= THRESHOLD) {
                  delayStatus = "on-time";
                  delayColor = "text-gray-500";
                } else if (delaySeconds > 0) {
                  delayStatus = "late";
                  delayText = `~${formatDelaySeconds(delaySeconds)} late`;
                  delayColor = "text-red-600";
                } else {
                  delayStatus = "early";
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
                    </div>

                    <div className="flex flex-col items-end">
                      <span className={`text-sm font-medium ${delayColor}`}>
                        {delaySeconds !== null ? delayText : "No delay data"}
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

        {/* Empty State */}
        {!loading && trips.length === 0 && (matchedOrigin || matchedDestination) && (
          <Card padding="lg" className="text-center">
            <FiMapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No trips found for this route</p>
            <p className="text-sm text-gray-400 mt-1">Try different stops</p>
          </Card>
        )}
      </div>
    </div>
  );
}