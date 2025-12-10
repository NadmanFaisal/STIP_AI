import { FiArrowRight, FiClock } from "react-icons/fi";
import { Card } from "~/components/ui";
import type { Trip } from "../types";
import { TripLegList } from "./TripLegList";
import { formatDelaySeconds } from "../utils";

export function TripCard({ trip }: { trip: Trip }) {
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
    <Card padding="lg">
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
            {trip.numStops !== null && <span>{trip.numStops} stops</span>}
          </div>

          <TripLegList legs={trip.legs || []} />
        </div>

        <div className="flex flex-col items-end">
          <span className={`text-sm font-medium ${delayColor}`}>{delayText}</span>
          {trip.originDate && (
            <span className="text-xs text-gray-400 mt-1">{trip.originDate}</span>
          )}
        </div>
      </div>
    </Card>
  );
}
