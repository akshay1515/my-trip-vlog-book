export interface LatLngPoint {
  lat: number;
  lng: number;
}

export type InAppNavMode = 'point' | 'day';
export type NearbyPitStopCategory = 'gas_station' | 'restaurant' | 'medical' | 'atm';

export interface InAppNavTarget {
  mode: InAppNavMode;
  dayNumber?: number;
  destinationQuery?: string;
  destinationLabel?: string;
  destinationLocation?: { lat: number; lng: number };
  originQuery?: string;
  originLabel?: string;
  preferGpsOrigin?: boolean;
  stopId?: string;
  nonce?: number;
}
