import type { Trip } from "../types";
import TripCard from "./TripCard";

export function TripResults({ trips }: { trips: Trip[] }) {
  if (!trips || trips.length === 0) return null;

  return (
    <div className="mt-8 space-y-6">
      {trips.map((t, i) => (
        <TripCard key={i} trip={t} />
      ))}
    </div>
  );
}
