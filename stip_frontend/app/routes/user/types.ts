export type Stop = {
    extId: string;
    name: string;
  };
  
  export type TripLeg = {
    type: string | null;
    mode: string | null;
    originName: string | null;
    destinationName: string | null;
    originTime: string | null;
    destinationTime: string | null;
    lineName: string | null;
  };
  
  export type Trip = {
    originName: string | null;
    destinationName: string | null;
    originTime: string | null;
    destinationTime: string | null;
    totalDurationMinutes: number | null;
    numStops: number | null;
    legs?: TripLeg[];
  };
  
  
  export type BusStop = {
    stopSequence: number;
    stopId: string;
    stopName: string;
  };
  
  export type BusLine = {
    lineName: string;
    directionId: number;
    headsign: string | null;
    originStopName: string | null;
    destinationStopName: string | null;
    numStops: number;
    histAvgDelaySeconds: number | null;
    avgGroundTruthSeconds: number | null;
    stops: BusStop[];
  };
  