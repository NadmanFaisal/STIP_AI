import type { Trip } from "../types";
import { formatDelaySeconds } from "../utils";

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
      delayColor = "text-gray-500";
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
      
      {/* ================== TOP HEADER ================== */}
      <div className="flex items-center justify-between w-full">
        
        {/* LEFT: times + bus line chips */}
        <div className="flex items-center gap-3">
          <span className="text-xl font-semibold text-gray-900">
            {formatTime(trip.originTime)}
          </span>

          <span className="text-gray-400">→</span>

          <span className="text-xl font-semibold text-gray-900">
            {formatTime(trip.destinationTime)}
          </span>

          {/* Line chips */}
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

        {/* RIGHT: duration + stops */}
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

      {/* ========== Delay ========== */}
      <p className={`mt-2 font-medium ${delayColor}`}>{delayText}</p>


      {/* ========== LEGS (Bus + Walking) ========== */}
      {trip.legs && trip.legs.length > 0 && (
        <div className="mt-5 space-y-6">
          {trip.legs.map((leg, index) => {
            const isBus = leg.mode === "bus";
            const start = cleanStopName(leg.originName);
            const end = cleanStopName(leg.destinationName);

            return (
              <div key={index}>
                
                {/* ========== HEADER: "Take bus 144" or "Walk" ========== */}
                <p className="text-sm text-gray-800">
                  {isBus ? (
                    <span className="text-blue-700 font-bold">
                      Take bus {leg.lineName}
                    </span>
                  ) : (
                    <span className="font-semibold">Walk</span>
                  )}{" "}
                  <span className="text-blue-700 font-semibold">{start}</span>
                  {" → "}
                  <span className="text-blue-700 font-semibold">{end}</span>
                </p>

                {/* ========== Times ========== */}
                <div className="flex items-center justify-between px-1 mt-1 mb-1">
                  <span className="text-blue-700 font-semibold text-sm">
                    {formatTime(leg.originTime)}
                  </span>

                  <span className="text-blue-700 font-semibold text-sm">
                    {formatTime(leg.destinationTime)}
                  </span>
                </div>

                {/* ========== Blue Line (ONLY FOR BUS LEGS) ========== */}
                {isBus && (
                  <div className="flex items-center mt-1">
                    {/* Start stop */}
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 bg-blue-600 rounded-full" />
                    </div>

                    {/* Line */}
                    <div className="flex-1 h-1 bg-blue-300 mx-2 rounded-full"></div>

                    {/* End stop */}
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 bg-blue-600 rounded-full" />
                    </div>
                  </div>
                )}

                {/* ========== Stop names under line ========== */}
                {isBus && (
                  <div className="mt-1 flex items-center justify-between px-1">
                    <span className="text-blue-700 font-semibold text-sm">
                      {start}
                    </span>
                    <span className="text-blue-700 font-semibold text-sm">
                      {end}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
