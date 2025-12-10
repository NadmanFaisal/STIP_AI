// app/components/MyFavorites.tsx

import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import type {
  Favorite,
  FavoriteStop,
  FavoriteRoute,
  FavoriteTrip,
} from "../types/favorites";

const FAVORITES_API_BASE_URL =
  "http://127.0.0.1:8002/api/travel-planner/favorites";

export function MyFavorites() {
  const { token } = useAuth();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const resp = await fetch(FAVORITES_API_BASE_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!resp.ok) {
          const data = await resp.json().catch(() => null);
          throw new Error(
            (data && data.error) ||
              `Failed to load favorites (${resp.status})`
          );
        }

        const data = await resp.json();
        const list: Favorite[] = data.favorites ?? data;
        setFavorites(list);
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Could not fetch favorites.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [token]);

  async function handleRemove(id: number) {
    if (!token) return;

    try {
      const resp = await fetch(`${FAVORITES_API_BASE_URL}/${id}/`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => null);
        throw new Error(
          (data && data.error) ||
            `Failed to remove favorite (${resp.status})`
        );
      }

      setFavorites((prev) => prev.filter((f) => f.id !== id));
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to remove favorite.");
    }
  }

  if (!token) return null;

  const stopFavs = favorites.filter((f) => f.kind === "stop") as FavoriteStop[];
  const routeFavs = favorites.filter(
    (f) => f.kind === "route"
  ) as FavoriteRoute[];
  const tripFavs = favorites.filter((f) => f.kind === "trip") as FavoriteTrip[];

  return (
    <section>
      <h2>My favourites</h2>

      {loading && <p>Loading favourites…</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {!loading && favorites.length === 0 && !error && (
        <p>You have yet to save any favourites.</p>
      )}

      {stopFavs.length > 0 && (
        <div>
          <h3>Stops</h3>
          <ul>
            {stopFavs.map((fav) => (
              <li key={fav.id}>
                ★ {fav.stopName}{" "}
                <button type="button" onClick={() => handleRemove(fav.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {routeFavs.length > 0 && (
        <div>
          <h3>Lines</h3>
          <ul>
            {routeFavs.map((fav) => (
              <li key={fav.id}>
                ★ Line {fav.lineName}
                {fav.headsign ? ` – ${fav.headsign}` : ""}{" "}
                <button type="button" onClick={() => handleRemove(fav.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tripFavs.length > 0 && (
        <div>
          <h3>Trips</h3>
          <ul>
            {tripFavs.map((fav) => (
              <li key={fav.id}>
                ★ {fav.originName} → {fav.destinationName}{" "}
                <button type="button" onClick={() => handleRemove(fav.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
