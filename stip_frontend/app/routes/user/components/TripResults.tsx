import type { Trip } from "../types";
import { TripCard } from "./TripCard";

export function TripResults({ trips }: { trips: Trip[] }) {
  if (trips.length === 0) return null;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-700">
        {trips.length} trip{trips.length !== 1 ? "s" : ""} found
      </h2>

      {trips.map((trip, i) => (
        <TripCard key={i} trip={trip} />
      ))}
    </div>
  );
}
