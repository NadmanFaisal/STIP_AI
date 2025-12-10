export const API_BASE_URL = "http://127.0.0.1:8002/api/travel-planner";

export const FULL_TRIP_SEARCH_URL = `${API_BASE_URL}/full-trip/search/`;
export const BUS_LINES_URL = `${API_BASE_URL}/bus-lines/`;

export async function fetchTrips(origin: string, destination: string) {
  const url = `${FULL_TRIP_SEARCH_URL}?origin=${encodeURIComponent(
    origin.trim()
  )}&destination=${encodeURIComponent(destination.trim())}`;

  const response = await fetch(url, { method: "GET" });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || "Failed to fetch trips");
  }

  return response.json();
}

export async function fetchBusLines() {
  const response = await fetch(BUS_LINES_URL, { method: "GET" });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || "Failed to load bus lines");
  }

  return response.json();
}
