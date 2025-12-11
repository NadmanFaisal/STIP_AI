export function formatTime(t: string | null) {
  if (!t) return "";
  return t.slice(0, 5);
}

export function cleanStopName(name: string | null) {
  if (!name) return "";
  return name.replace("(Stockholm kn)", "").trim();
}

export function formatSeconds(sec: number) {
  const s = Math.round(sec);
  if (s < 60) return `${s} sec`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r === 0 ? `${m} min` : `${m} min ${r} sec`;
}
