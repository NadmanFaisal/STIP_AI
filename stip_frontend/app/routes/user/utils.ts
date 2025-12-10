// Format seconds into human-readable delay text
export function formatDelaySeconds(seconds: number): string {
    const total = Math.round(seconds);
    const minutes = Math.floor(total / 60);
    const secs = total % 60;
  
    if (minutes === 0) return `${secs} second${secs === 1 ? "" : "s"}`;
    if (secs === 0) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
    return `${minutes} min ${secs} sec`;
  }
  
  // Remove "(Stockholm kn)" and extra spaces
    export function cleanStopName(name: string | null): string {
    if (!name) return "";
    return name.replace(/\(Stockholm kn\)/gi, "").trim();
  }
  
  // Format time: "21:04:00" → "21:04"
  export function formatTimeShort(time: string | null): string {
    if (!time) return "";
    const parts = time.split(":");
    return `${parts[0]}:${parts[1]}`;
  }
  

  const THRESHOLD_SECONDS_ML = 5;
  
  // Builds a human-readable ML delay prediction label
  export function renderPredictedDelayLabel(
    predictedSeconds: number,
    isLate: number | null,
    confidenceScore: string | null
  ): string {
    const raw = predictedSeconds;
    const absSeconds = Math.round(Math.abs(raw));
  
    let text: string;
  
    if (absSeconds <= THRESHOLD_SECONDS_ML) {
      text = "on time";
    } else {
      const formatted = formatDelaySeconds(absSeconds);
      text =
        raw > 0
          ? `Estimated arrival: ${formatted} late`
          : `Estimated arrival: ${formatted} early`;
    }
  
    const labelPrefix =
      isLate === 1
        ? "Likely late – "
        : isLate === 0
        ? "Likely on time – "
        : "Delay estimate: ";
  
    let confidenceFragment: string | null = null;
  
    if (confidenceScore != null) {
      const trimmed = String(confidenceScore).trim();
      const num = parseFloat(trimmed.replace("%", ""));
      if (!Number.isNaN(num)) {
        const pct = num <= 1 ? num * 100 : num;
        const rounded = Math.round(pct);
        confidenceFragment = `${rounded}% confidence`;
      }
    }
  
    return confidenceFragment
      ? `${labelPrefix}${text} · ${confidenceFragment}`
      : `${labelPrefix}${text}`;
  }
  