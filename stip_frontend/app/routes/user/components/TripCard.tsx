// app/routes/user/components/TripCard.tsx
import type { Trip } from "../types";
import { cleanStopName, formatTime, decideLegDelayLabel } from "../utils";

export default function TripCard({ trip }: { trip: Trip }) {
  const uniqueLines = Array.from(
    new Set(
      (trip.legs ?? [])
        .filter((l) => l.lineName)
        .map((l) => l.lineName!.trim())
    )
  );

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-200 mb-6">
      {/* ===== Header ===== */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Left: times + tags */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xl sm:text-2xl font-bold text-gray-900">
              {formatTime(trip.originTime)}
            </span>
            <span className="text-gray-400 text-lg sm:text-xl font-semibold">→</span>
            <span className="text-xl sm:text-2xl font-bold text-gray-900">
              {formatTime(trip.destinationTime)}
            </span>

            <div className="flex flex-wrap items-center gap-2 ml-1">
              {uniqueLines.map((ln) => (
                <span
                  key={ln}
                  className="px-2 py-1 bg-blue-100 text-blue-700 text-xs sm:text-sm font-bold rounded-md"
                >
                  {ln}
                </span>
              ))}
            </div>
          </div>

          {/* Right: duration/stops */}
          <div className="flex flex-wrap items-center gap-2">
            {trip.totalDurationMinutes != null && (
              <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm sm:text-base font-bold rounded-lg">
                {trip.totalDurationMinutes} min
              </span>
            )}
            {trip.numStops != null && (
              <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm sm:text-base font-bold rounded-lg">
                {trip.numStops} stops
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ===== Legs ===== */}
      {trip.legs?.length ? (
        <div className="mt-5 space-y-7">
          {trip.legs.map((leg, i) => {
            const start = cleanStopName(leg.originName);
            const end = cleanStopName(leg.destinationName);

            const isBus = leg.mode === "bus";
            const isWalk = leg.mode === "walk";

            const decision = decideLegDelayLabel(leg);

            // line styles
            const dotClass = isWalk ? "bg-gray-500" : "bg-blue-600";
            const lineClass = isWalk
              ? "border-t-2 border-dashed border-gray-400"
              : "h-1 bg-blue-400";

            return (
              <div key={i} className="min-w-0">
                {/* Label */}
                <p className="text-base sm:text-lg font-bold text-black">
                  {isBus ? `Take bus ${leg.lineName}` : "Walk"}
                </p>

                {/* Give breathing room between label & the route line/times */}
                <div className="mt-3">
                  {/* Responsive “route line” using a RELATIVE container so dots CONNECT */}
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-start">
                    {/* Left block */}
                    <div className="min-w-0">
                      <div className="text-blue-700 font-bold text-sm sm:text-base">
                        {formatTime(leg.originTime)}
                      </div>
                      <div className="text-blue-700 font-semibold text-sm sm:text-base truncate">
                        {start}
                      </div>
                    </div>

                    {/* Middle line (connects dots) */}
                    <div className="relative w-full sm:w-[260px] md:w-[340px] h-10">
                      {/* line */}
                      {isWalk ? (
                        <div className={`absolute left-0 right-0 top-1/2 -translate-y-1/2 ${lineClass}`} />
                      ) : (
                        <div className={`absolute left-0 right-0 top-1/2 -translate-y-1/2 ${lineClass}`} />
                      )}

                      {/* left dot */}
                      <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full ${dotClass}`} />
                      {/* right dot */}
                      <div className={`absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full ${dotClass}`} />
                    </div>

                    {/* Right block */}
                    <div className="min-w-0 sm:text-right">
                      <div className="text-blue-700 font-bold text-sm sm:text-base">
                        {formatTime(leg.destinationTime)}
                      </div>
                      <div className="text-blue-700 font-semibold text-sm sm:text-base truncate">
                        {end}
                      </div>
                    </div>
                  </div>

                  {/* Prediction */}
                  <p className={`mt-2 text-base sm:text-lg ${decision.colorClass}`}>
                    {decision.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
