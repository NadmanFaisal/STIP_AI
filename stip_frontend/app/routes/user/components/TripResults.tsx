import TripCard from "./TripCard";
import type { Trip } from "../types";

export function TripResults({ trips }: { trips: Trip[] }) {
  if (!trips || trips.length === 0) return null;

  return (
    <div className="mt-6 space-y-6">
      {trips.map((trip, idx) => (
        <TripCard key={idx} trip={trip} />
      ))}
    </div>
  );
}
