// Imports
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useState } from "react";
import type { FormEvent } from "react";
import type {Route} from "../../.react-router/types/app/+types/root";

// Meta function
export function meta({}: Route.MetaArgs) {
    return [
        { title: "STIP - User page" },
        {
            name: "description",
            content: "STIP - Home page for logged in users",
        }
    ]
}

// Types
type Stop = {
    extId: string;
    name: string;
}

type Trip = {
    originName: string | null;
    destinationName: string | null;
    originTime: string | null;
    destinationTime: string | null;
    totalDurationMinutes: number | null;
    numStops: number | null;
    lineName: string | null;
    originDate: string | null;
    destinationDate: string | null;

}

// ResRobot URLs
const API_BASE_URL = "http://127.0.0.1:8001/api/travel-planner";
const STOP_SEARCH_URL = `${API_BASE_URL}/stops/search/`;
const TRIP_SEARCH_URL = `${API_BASE_URL}/trips/search/`;

// Default export from this file --> Home page for logged in users
export default function UserPage() {
  const { token, logout, isHydrated } = useAuth();
  const [stop, setStop] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [stops, setStops] = useState<Stop[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);


  async function handleStopSearch(e: FormEvent<HTMLFormElement>) {
      // Prevent the browser from normal HTML page reload
      e.preventDefault();
      setError(null);

      if (!stop) {
          setError("Please enter a stop to look up!")
          return
      }

      // set loading state
      setLoading(true);

      try {

          // Build URL with ?q=stop
          const url = `${STOP_SEARCH_URL}?q=${encodeURIComponent(stop)}`

          const response = await fetch(url, {
              method: "GET",
          });

          if (!response.ok) {
              const message = response.status === 401 ? "Invalid stop search" : "Search failed";
              throw new Error(message);
          }

          const data = await response.json();
          setStops(data.stops ?? []);
          setTrips([]);
          console.log("Stop search result:", data);
      } catch (err: any) {
          console.error(err);
          setError(err.message || "Failed to search for stop.");
      } finally {
          setLoading(false);
      }
  }

  async function handleTripSearch(e: FormEvent<HTMLFormElement>){
      // Prevent the browser from normal HTML page reload
      e.preventDefault();
      setError(null);

      // set loading state
      setLoading(true);


      try {

          // Build URL with origin/destination extIds (will be reworked to work with input names)
          const url = `${TRIP_SEARCH_URL}?originId=${encodeURIComponent(origin)}&destId=${encodeURIComponent(destination)}`;

          const response = await fetch(url, {
              method: "GET",
          });

          if (!response.ok) {
              const message = response.status === 401 ? "Invalid trip search" : "Search failed";
              throw new Error(message);
          }

          const data = await response.json();
          setTrips(data.trips ?? []);
          console.log("Trip search result:", data);
      } catch (err: any) {
          console.error(err);
          setError(err.message || "Failed to search for trip.");
      } finally {
          setLoading(false);
      }
  }


  // Wait for react hydration to asure safe logins
  if (!isHydrated) {
    return <p>Loading...</p>;
  }

  // If no token found, navigate to login page
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div>
      <h1>User page</h1>
      <p>You are logged in</p>
        <div>
            <form onSubmit={handleStopSearch}>
                <div>
                    <label>
                        Enter Stop
                        <input
                            type="text"
                            value={stop}
                            autoComplete="stop"
                            onChange={(e) => setStop(e.target.value)}
                            disabled={loading}
                        />
                    </label>
                </div>

                {error && <p style={{ color: "red" }}>{error}</p>}

                <button type="submit">
                    Search stop
                </button>
            </form>
            {/* Stop search list */}
            {stops.length >> 0 && (
                <div>
                    <h3>Stops</h3>
                    <ul>
                      {stops.map((s) => (
                        <li key={s.extId}>
                          {s.name} (extId: {s.extId})
                        </li>
                      ))}
                    </ul>
                </div>
            )}
        </div>
        <div>
            <form onSubmit={handleTripSearch}>
                <div>
                    <label>
                        Enter your trip origin
                        <input
                            type="text"
                            value={origin}
                            autoComplete="origin"
                            onChange={(e) => setOrigin(e.target.value)}
                            disabled={loading}
                        />
                    </label>
                </div>
                <div>
                    <label>
                        Enter your trip destination
                        <input
                            type="text"
                            value={destination}
                            autoComplete="destination"
                            onChange={(e) => setDestination(e.target.value)}
                            disabled={loading}
                        />
                    </label>
                </div>

                {error && <p style={{ color: "red" }}>{error}</p>}

                <button type="submit">
                    Search trip
                </button>
            </form>
            {/* Trip search list  */}
            {trips.length > 0 && (
              <div>
                <h3>Trips</h3>
                <ul>
                  {trips.map((t, index) => (
                    <li key={index}>
                      <strong>
                        {t.originName} → {t.destinationName}
                      </strong>
                      <div>
                        {t.totalDurationMinutes != null && (
                          <span>{t.totalDurationMinutes} min</span>
                        )}
                        {t.numStops != null && <span> · {t.numStops} stops</span>}
                        {t.lineName && <span> · Line {t.lineName}</span>}
                      </div>
                      {t.originTime && t.destinationTime && (
                        <div>
                          {t.originTime} → {t.destinationTime}
                        </div>
                      )}
                      {t.originDate && t.destinationDate && (
                        <div>
                          {t.originDate} → {t.destinationDate}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
        </div>
      <button onClick={logout}>Log out</button>
    </div>
  );
}