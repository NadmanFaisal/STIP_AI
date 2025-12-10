export type FavoriteKind = "stop" | "route" | "trip";

export interface FavoriteBase {
  id: number;
  kind: FavoriteKind;
  createdAt?: string;
}

/**
 * Favorite "stop" – a specific SL stop (ResRobot extId)
 */
export interface FavoriteStop extends FavoriteBase {
  kind: "stop";
  stopExtId: string;
  stopName: string;
}

/**
 * Favorite "route" – a bus line + direction
 */
export interface FavoriteRoute extends FavoriteBase {
  kind: "route";
  lineName: string;       // I.e. "4"
  directionId: number;    // 0/1 or similar
  headsign?: string | null;
}

/**
 * Favorite "trip" – origin → destination combo
 */
export interface FavoriteTrip extends FavoriteBase {
  kind: "trip";
  originName: string;
  destinationName: string;
  originExtId?: string | null;
  destinationExtId?: string | null;
  tripKey?: string | null;
}

export type Favorite = FavoriteStop | FavoriteRoute | FavoriteTrip;
