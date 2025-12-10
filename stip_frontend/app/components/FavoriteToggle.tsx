import { useState } from "react";
import type { MouseEvent } from "react";
import { useAuth } from "../auth/AuthContext";
import type { FavoriteKind } from "../types/favorites";

const FAVORITES_API_BASE_URL =
  "http://127.0.0.1:8002/api/travel-planner/favorites";

type FavoriteMetadata = {
  stopName?: string;
  lineName?: string;
  directionId?: number;
  headsign?: string | null;
  originName?: string | null;
  destinationName?: string | null;
};

/**
 * A reusable favorite toggle (star icon).
 *
 * Backend API:
 *   POST   /api/travel-planner/favorites
 *   DELETE /api/travel-planner/favorites/:id/
 */
type FavoriteToggleProps = {
  kind: FavoriteKind;
  targetId: string;
  label?: string;
  initialFavoriteId?: number | null;
  initialIsFavorite?: boolean;
  metadata?: FavoriteMetadata;
  className?: string;
  ariaLabelWhenOff?: string;
  ariaLabelWhenOn?: string;
  onChange?(value: { isFavorite: boolean; favoriteId: number | null }): void;
};

export function FavoriteToggle({
  kind,
  targetId,
  label,
  initialFavoriteId = null,
  initialIsFavorite,
  metadata,
  className,
  ariaLabelWhenOff,
  ariaLabelWhenOn,
  onChange,
}: FavoriteToggleProps) {
  const { token } = useAuth();

  const [isFavorite, setIsFavorite] = useState(
    initialIsFavorite ?? initialFavoriteId != null
  );
  const [favoriteId, setFavoriteId] = useState<number | null>(
    initialFavoriteId
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If no token
  if (!token) {
    return null;
  }

  const labelOff =
    ariaLabelWhenOff ??
    `Save ${kind === "stop" ? "stop" : kind} as favorite`;
  const labelOn =
    ariaLabelWhenOn ??
    `Remove ${kind === "stop" ? "stop" : kind} from favorites`;

  async function handleToggleClick(e: MouseEvent<HTMLButtonElement>) {
    e.stopPropagation(); // So clicking star doesn't trigger parent click handlers
    if (isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      if (!isFavorite) {
        // CREATE favorite
        const resp = await fetch(FAVORITES_API_BASE_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kind,
            targetId,
            ...(metadata || {}),
          }),
        });

        if (!resp.ok) {
          const data = await resp.json().catch(() => null);
          throw new Error(
            (data && data.error) || `Failed to save favorite (${resp.status})`
          );
        }

        const data = await resp.json();
        const newId: number = data.id;
        setIsFavorite(true);
        setFavoriteId(newId);
        onChange?.({ isFavorite: true, favoriteId: newId });
      } else {
        // REMOVE favorite
        if (favoriteId == null) {
          throw new Error("Missing favorite id for deletion");
        }

        const resp = await fetch(
          `${FAVORITES_API_BASE_URL}/${favoriteId}/`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!resp.ok) {
          const data = await resp.json().catch(() => null);
          throw new Error(
            (data && data.error) ||
              `Failed to remove favorite (${resp.status})`
          );
        }

        setIsFavorite(false);
        setFavoriteId(null);
        onChange?.({ isFavorite: false, favoriteId: null });
      }
    } catch (err: any) {
      console.error(err);
      setError(
        err.message || "Could not update favorite. Please try again later."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <span className={className}>
      <button
        type="button"
        onClick={handleToggleClick}
        disabled={isLoading}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? labelOn : labelOff}
      >
        {isFavorite ? "★" : "☆"}
        {label ? ` ${label}` : null}
      </button>
      {error && <span style={{ color: "red" }}> {error}</span>}
    </span>
  );
}
