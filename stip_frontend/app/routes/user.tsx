import { Navigate } from "react-router-dom";
import { useAuth } from "~/auth/AuthContext";
import { useState, useEffect } from "react";
import type { Trip, BusLine, Stop } from "./user/types";
import { fetchTrips, fetchBusLines } from "./user/api";
import { TripSearchForm } from "./user/components/TripSearchForm";
import { MatchedStops } from "./user/components/MatchedStops";
import { TripResults } from "./user/components/TripResults";
import { BusLinesTable } from "./user/components/BusLinesTable";
import { LoadingScreen } from "./user/components/LoadingScreen";

export default function UserPage() {
  const auth = useAuth();
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [trips, setTrips] = useState<Trip[]>([]);
  const [matchedOrigin, setMatchedOrigin] = useState<Stop | null>(null);
  const [matchedDestination, setMatchedDestination] = useState<Stop | null>(null);

  const [busLines, setBusLines] = useState<BusLine[]>([]);
  const [busLinesError, setBusLinesError] = useState<string | null>(null);
  const [expandedLineKey, setExpandedLineKey] = useState<string | null>(null);

  const token = auth?.token;
  const isHydrated = auth?.isHydrated ?? false;
  console.log("UserPage token:", token);
  console.log("Hydrated:", isHydrated);


  useEffect(() => {
    fetchBusLines()
      .then((data) => setBusLines(data.busLines ?? []))
      .catch((err) => setBusLinesError(err.message));
  }, []);

  async function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!origin.trim() || !destination.trim()) {
      setError("Please enter both origin and destination stops.");
      return;
    }

    setLoading(true);

    try {
      const data = await fetchTrips(origin, destination);
      setMatchedOrigin(data.origin ?? null);
      setMatchedDestination(data.destination ?? null);
      setTrips(data.trips ?? []);
    } catch (err: any) {
      setError(err.message);
      setMatchedOrigin(null);
      setMatchedDestination(null);
      setTrips([]);
    } finally {
      setLoading(false);
    }
  }

  function toggleBusLine(line: BusLine) {
    const key = `${line.lineName}-${line.directionId}`;
    setExpandedLineKey((prev) => (prev === key ? null : key));
  }

  if (!isHydrated) return <LoadingScreen />;
  if (!token) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <h1 className="text-2xl font-bold text-blue-600 mb-2">Trip Planner</h1>
        <p className="text-gray-500 mb-8">Plan your journey with real-time delay predictions</p>

        <TripSearchForm
          origin={origin}
          destination={destination}
          setOrigin={setOrigin}
          setDestination={setDestination}
          loading={loading}
          error={error}
          onSubmit={handleSearch}
        />

        <MatchedStops
          origin={origin}
          destination={destination}
          matchedOrigin={matchedOrigin}
          matchedDestination={matchedDestination}
        />

        <TripResults trips={trips} />

        <BusLinesTable
          busLines={busLines}
          busLinesError={busLinesError}
          expandedLineKey={expandedLineKey}
          toggleBusLine={toggleBusLine}
        />
      </div>
    </div>
  );
}
