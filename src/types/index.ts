export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Stop {
  id: string;
  name: string;
  coordinates: Coordinates;
  line?: string; // e.g. "34T", "E5"
}

export interface Alarm {
  id: string;
  stop: Stop;
  radiusMeters: number;   // trigger distance
  isActive: boolean;
  createdAt: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

// Each active tracking target — used by LocationService for multi-alarm
export interface TrackingTarget {
  alarmId: string;
  coordinates: Coordinates;
  baseRadiusMeters: number; // user-set radius; expanded by speed at runtime
  stopName: string;
}

export interface SavedLocation {
  id: string;
  lat: number;
  lng: number;
  name: string;
  radius: number;
  createdAt: number;
  isFavorite?: boolean;
}

export type AlarmStatus =
  | 'idle'
  | 'searching'      // GPS acquiring
  | 'tracking'       // actively monitoring distance
  | 'triggered'      // within radius, alarm firing
  | 'dismissed';     // user dismissed

export interface LocationState {
  coordinates: Coordinates | null;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  timestamp: number | null;
  error: string | null;
}
