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
    originDate: string | null;
    destinationTime: string | null;
    destinationDate: string | null;
    lineName: string | null;
    lineId: string | null;
    groundTruthDelay: number | null;
    histAvgDelaySeconds: number | null;
    mlIsLate: number | null;
    mlConfidenceScore: string | null;
    mlPredictedDelaySeconds: number | null;
  };
  
  export type Trip = {
    originName: string | null;
    destinationName: string | null;
    originTime: string | null;
    destinationTime: string | null;
    totalDurationMinutes: number | null;
    numStops: number | null;
    lineName: string | null;
    originDate: string | null;
    destinationDate: string | null;
    histAvgDelaySeconds: number | null;
    groundTruthDelay: number | null;
    mlIsLate: number | null;
    mlConfidenceScore: string | null;
    mlPredictedDelaySeconds: number | null;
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
  