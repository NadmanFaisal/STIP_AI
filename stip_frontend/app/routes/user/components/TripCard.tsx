import type { Trip } from "../types";
import { formatDelaySeconds } from "../utils";
import { FiArrowRight } from "react-icons/fi";

function formatTime(t: string | null) {
  if (!t) return "";
  return t.slice(0, 5); // "21:20:00" -> "21:20"
}

function cleanStopName(name: string | null) {
  if (!name) return "";
  return name.replace("(Stockholm kn)", "").trim();
}

export default function TripCard({ trip }: { trip: Trip }) {
  const uniqueLines = Array.from(
    new Set(
      (trip.legs ?? [])
        .filter((l) => l.lineName)
        .map((l) => l.lineName!.trim())
    )
  );

  const delaySeconds = trip.histAvgDelaySeconds;
  let delayText = "No delay data";
  let delayColor = "text-gray-500";

  if (typeof delaySeconds === "number") {
    if (Math.abs(delaySeconds) <= 5) {
      delayText = "On time";
      delayColor = "text-gray-600";
    } else if (delaySeconds > 0) {
      delayText = `${formatDelaySeconds(delaySeconds)} late`;
      delayColor = "text-red-600";
    } else {
      delayText = `${formatDelaySeconds(delaySeconds)} early`;
      delayColor = "text-green-600";
    }
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 mb-6">

      {/* ================= HEADER ================= */}
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-3">
          <span className="text-xl font-semibold text-gray-900">
            {formatTime(trip.originTime)}
          </span>

          <FiArrowRight className="text-gray-400" />

          <span className="text-xl font-semibold text-gray-900">
            {formatTime(trip.destinationTime)}
          </span>

          <div className="flex items-center gap-2 ml-3">
            {uniqueLines.map((ln) => (
              <span
                key={ln}
                className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-md"
              >
                {ln}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {trip.totalDurationMinutes != null && (
            <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm font-semibold rounded-lg">
              {trip.totalDurationMinutes} min
            </span>
          )}
          {trip.numStops != null && (
            <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm font-semibold rounded-lg">
              {trip.numStops} stops
            </span>
          )}
        </div>
      </div>

      <p className={`mt-2 font-medium ${delayColor}`}>{delayText}</p>


      {/* ================= LEGS ================= */}
      {trip.legs && trip.legs.length > 0 && (
        <div className="mt-4 space-y-10">
          {trip.legs.map((leg, index) => {
            const start = cleanStopName(leg.originName);
            const end = cleanStopName(leg.destinationName);
            const isBus = leg.mode === "bus";
            const isWalk = leg.mode === "walk";

            return (
              <div key={index}>
                {/* Title */}
                <p className="text-sm font-semibold text-black">
                  {isBus ? `Take bus ${leg.lineName}` : "Walk"}
                </p>

                {/* ===== TIMELINE BAR WITH TIMES ABOVE ===== */}
                <div className="mt-3">
                  
                  {/* === Time labels ABOVE the dots === */}
                  <div className="flex justify-between mx-4 mb-1">
                    <span className="text-xs font-medium text-black">
                      {formatTime(leg.originTime)}
                    </span>
                    <span className="text-xs font-medium text-black">
                      {formatTime(leg.destinationTime)}
                    </span>
                  </div>

                  {/* === Main bar with dots === */}
                  <div className="flex items-center w-full">
                    {/* Left label */}
                    <span className="text-sm text-blue-700 font-semibold mr-3 whitespace-nowrap">
                      {start}
                    </span>

                    {/* Dots & Line perfectly touching */}
                    <div className="flex items-center flex-1">
                      {/* Left dot */}
                      <div className="w-3 h-3 bg-blue-600 rounded-full"></div>

                      {/* Line */}
                      {isBus ? (
                        <div className="h-1 bg-blue-300 flex-1"></div>
                      ) : (
                        <div className="border-t-2 border-gray-400 border-dashed flex-1"></div>
                      )}

                      {/* Right dot */}
                      <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                    </div>

                    {/* Right label */}
                    <span className="text-sm text-blue-700 font-semibold ml-3 whitespace-nowrap">
                      {end}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
