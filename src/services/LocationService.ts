// TODO: Sentry integration — import * as Sentry from '@sentry/react-native';

import Geolocation from '@react-native-community/geolocation';
type GeoPosition = { coords: { latitude: number; longitude: number; speed: number | null; accuracy: number } };
type GeoError = { message: string; code: number };
import { Platform } from 'react-native';

// Required on Android before any geolocation call
Geolocation.setRNConfiguration({
  skipPermissionRequests: true, // we handle permissions ourselves
  authorizationLevel: 'whenInUse',
  locationProvider: 'auto',
});
import { calculateDistance } from '../utils/distance';
import { effectiveRadius } from '../utils/speedBasedRadius';
import { friendlyLocationError } from '../utils/errorMessages';
import { Analytics } from '../utils/analytics';
import type { Coordinates, TrackingTarget } from '../types';

type ProximityCallback      = (alarmId: string, stopName: string) => void;
type LocationUpdateCallback = (
  coords: Coordinates,
  speedMs: number,
  distances: Record<string, number>,
) => void;
type ErrorCallback = (message: string) => void;

export class LocationServiceError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
    this.name = 'LocationServiceError';
  }
}

class LocationService {
  private targets       = new Map<string, TrackingTarget>();
  private triggered     = new Set<string>();
  private watchId: number | null = null;

  private onProximity:      ProximityCallback      = () => {};
  private onLocationUpdate: LocationUpdateCallback = () => {};
  private onError:          ErrorCallback          = () => {};

  // ─── Public API ────────────────────────────────────────────────────────────

  async startTracking(
    targets: TrackingTarget[],
    onProximity: ProximityCallback,
    onLocationUpdate: LocationUpdateCallback,
    onError: ErrorCallback = () => {},
  ): Promise<void> {
    if (targets.length === 0) {
      throw new LocationServiceError('NO_TARGETS', 'En az bir hedef nokta gerekli.');
    }

    this.targets.clear();
    this.triggered.clear();
    for (const t of targets) this.targets.set(t.alarmId, t);
    this.onProximity      = onProximity;
    this.onLocationUpdate = onLocationUpdate;
    this.onError          = onError;

    try {
      this.startWatching();
    } catch (err) {
      const msg = friendlyLocationError(err);
      Analytics.track('permission_denied', { raw: String(err) });
      // TODO: Sentry.captureException(err);
      this.onError(msg);
      throw new LocationServiceError('START_FAILED', msg);
    }
  }

  async addTarget(target: TrackingTarget): Promise<void> {
    this.targets.set(target.alarmId, target);
  }

  async removeTarget(alarmId: string): Promise<void> {
    this.targets.delete(alarmId);
    this.triggered.delete(alarmId);
    if (this.targets.size === 0) {
      await this.stopTracking();
    }
  }

  async stopTracking(): Promise<void> {
    this.targets.clear();
    this.triggered.clear();
    this.stopPolling();
  }

  async isTracking(): Promise<boolean> {
    return this.watchId !== null;
  }

  simulateLocation(coords: Coordinates, speedMs = 0): void {
    if (!__DEV__) return;
    this.handlePosition(coords, speedMs);
  }

  // ─── Private ───────────────────────────────────────────────────────────────

  private startWatching(): void {
    this.stopPolling();
    this.poll();
  }

  private poll(): void {
    if (this.targets.size === 0) return;

    console.log('[LocationService] polling...');

    Geolocation.getCurrentPosition(
      (pos: GeoPosition) => {
        const coords: Coordinates = {
          latitude:  pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        const speedMs = Math.max(0, pos.coords.speed ?? 0);
        console.log('[LocationService] got position', coords.latitude, coords.longitude);
        this.handlePosition(coords, speedMs);

        if (this.targets.size > 0) {
          this.watchId = setTimeout(() => this.poll(), 5000) as unknown as number;
        }
      },
      (err: GeoError) => {
        console.warn('[LocationService] getCurrentPosition error:', err.code, err.message);
        if (this.targets.size > 0) {
          this.watchId = setTimeout(() => this.poll(), 8000) as unknown as number;
        }
      },
      {
        enableHighAccuracy: false, // network-based: faster, works indoors
        timeout:            10000,
        maximumAge:         10000, // use cached location up to 10s old
      },
    );
  }

  private stopPolling(): void {
    if (this.watchId !== null) {
      clearTimeout(this.watchId as unknown as ReturnType<typeof setTimeout>);
      this.watchId = null;
    }
  }

  private handlePosition(coords: Coordinates, speedMs: number): void {
    if (this.targets.size === 0) return;

    const distances: Record<string, number> = {};

    for (const [id, target] of this.targets) {
      const dist = calculateDistance(coords, target.coordinates);
      distances[id] = dist;
      console.log(`[LocationService] ${target.stopName}: ${Math.round(dist)}m (radius: ${target.baseRadiusMeters}m)`);

      if (!this.triggered.has(id)) {
        const radius = effectiveRadius(target.baseRadiusMeters, speedMs);
        if (dist <= radius) {
          this.triggered.add(id);
          this.onProximity(id, target.stopName);
        }
      }
    }

    this.onLocationUpdate(coords, speedMs, distances);
  }
}

export default new LocationService();
