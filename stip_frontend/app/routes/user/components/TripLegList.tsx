import { renderPredictedDelayLabel, formatDelaySeconds } from "../utils";
import type { TripLeg } from "../types";

export function TripLegList({ legs }: { legs: TripLeg[] }) {
  if (!legs?.length) return null;

  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm font-medium text-gray-700">Steps</p>
      <ol className="text-sm pl-5 space-y-2">
        {legs.map((leg, index) => {
          const isBus = leg.mode === "bus";
          const labelPrefix = isBus
            ? `Bus ${leg.lineName}`
            : leg.mode === "walk"
            ? "Walk"
            : "Step";

          return (
            <li key={index}>
              <div>
                <strong>{labelPrefix}:</strong>{" "}
                {leg.originName} → {leg.destinationName}
              </div>
              <div>
                {leg.originTime} → {leg.destinationTime}
              </div>

              {isBus && leg.mlPredictedDelaySeconds != null && (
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
                      Math.round(Math.abs(leg.histAvgDelaySeconds))
                    )}
                  </div>
                )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
