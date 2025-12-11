import type { Trip } from "../types";
import { cleanStopName, formatTime, formatSeconds } from "../utils";

export default function TripCard({ trip }: { trip: Trip }) {
  const uniqueLines = Array.from(
    new Set(
      (trip.legs ?? [])
        .filter((l) => l.lineName)
        .map((l) => l.lineName!.trim())
    )
  );

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 mb-6">

      {/* ================= HEADER: Times + Tags + Duration ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 w-full">

        {/* LEFT SECTION */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="text-xl sm:text-2xl font-bold text-gray-900">
            {formatTime(trip.originTime)}
          </span>

          <span className="text-gray-400 text-lg sm:text-xl font-semibold">→</span>

          <span className="text-xl sm:text-2xl font-bold text-gray-900">
            {formatTime(trip.destinationTime)}
          </span>

          {/* LINE TAGS */}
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

        {/* RIGHT SECTION */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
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

      {/* ================= PER-LEG ROUTES ================= */}
      {trip.legs && trip.legs.length > 0 && (
        <div className="mt-5 space-y-8">
          {trip.legs.map((leg, i) => {
            const start = cleanStopName(leg.originName);
            const end = cleanStopName(leg.destinationName);

            // ----------------------------
            // HYBRID ML DECISION ENGINE
            // ----------------------------
            const rawConf = leg.mlConfidenceScore
              ? parseFloat(leg.mlConfidenceScore.replace("%", ""))
              : null;

            const rawDelay = leg.mlPredictedDelaySeconds ?? null;
            let classifierConfidence =
              rawConf !== null ? (rawConf >= 50 ? rawConf : 100 - rawConf) : null;

            let delay = rawDelay !== null ? Math.round(rawDelay) : null;

            if (delay !== null && delay < 0) delay = 0; // early = on time

            const logisticLate = leg.mlIsLate === 1;

            let finalText = "On time";
            let finalColor = "text-green-600 font-semibold";

            // RULE PRIORITIES
            if (delay !== null && delay > 45) {
              finalText = `${formatSeconds(delay)} late`;
              finalColor = "text-red-600 font-bold";
            } else if (classifierConfidence !== null && classifierConfidence >= 60) {
              if (logisticLate) {
                finalText = `${formatSeconds(delay ?? 0)} late`;
                finalColor = "text-red-600 font-bold";
              } else {
                finalText = "On time";
                finalColor = "text-green-600 font-semibold";
              }
            } else if (delay !== null && delay > 30) {
              finalText = `${formatSeconds(delay)} late`;
              finalColor = "text-red-600 font-bold";
            } else {
              if (logisticLate) {
                finalText = `${formatSeconds(delay ?? 0)} late`;
                finalColor = "text-red-600 font-bold";
              } else {
                finalText = "On time";
                finalColor = "text-green-600 font-semibold";
              }
            }

            const isBus = leg.mode === "bus";
            const isWalk = leg.mode === "walk";

            return (
              <div key={i}>

                {/* BUS / WALK LABEL */}
                <p className="text-base sm:text-lg font-bold text-black mb-2">
                  {isBus ? `Take bus ${leg.lineName}` : "Walk"}
                </p>

                {/* ================= ROUTE LINE (Responsive) ================= */}
                <div className="flex flex-col sm:flex-row sm:items-center w-full">

                  {/* TOP ROW: TIMES */}
                  <div className="flex justify-between sm:hidden mb-1">
                    <span className="text-blue-700 text-base font-bold">
                      {formatTime(leg.originTime)}
                    </span>
                    <span className="text-blue-700 text-base font-bold">
                      {formatTime(leg.destinationTime)}
                    </span>
                  </div>

                  {/* LINE + DOTS */}
                  <div className="flex items-center flex-1">
                    {/* LEFT DOT */}
                    <div
                      className={`w-4 h-4 rounded-full ${
                        isBus ? "bg-blue-600" : "bg-gray-500"
                      }`}
                    ></div>

                    {/* LINE */}
                    {isBus ? (
                      <div className="flex-1 h-1 bg-blue-400 mx-2"></div>
                    ) : (
                      <div className="flex-1 border-t-2 border-dashed border-gray-400 mx-2"></div>
                    )}

                    {/* RIGHT DOT */}
                    <div
                      className={`w-4 h-4 rounded-full ${
                        isBus ? "bg-blue-600" : "bg-gray-500"
                      }`}
                    ></div>
                  </div>

                  {/* TIMES (DESKTOP MODE) */}
                  <div className="hidden sm:flex justify-between flex-1 mt-1">
                    <span className="text-blue-700 text-lg font-bold">
                      {formatTime(leg.originTime)}
                    </span>
                    <span className="text-blue-700 text-lg font-bold">
                      {formatTime(leg.destinationTime)}
                    </span>
                  </div>
                </div>

                {/* STOP NAMES */}
                <div className="flex justify-between text-blue-700 font-semibold text-sm sm:text-base mt-1">
                  <span>{start}</span>
                  <span>{end}</span>
                </div>

                {/* PREDICTION */}
                <p className={`text-base sm:text-lg mt-1 ${finalColor}`}>{finalText}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
