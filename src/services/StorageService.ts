import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, MAX_RECENT_LOCATIONS } from '../constants';
import type { SavedLocation } from '../types';
import type { Alarm } from '../types';

// ─── Low-level helpers ────────────────────────────────────────────────────────

async function get<T>(key: string): Promise<T | null> {
  try {
    const val = await AsyncStorage.getItem(key);
    return val ? (JSON.parse(val) as T) : null;
  } catch {
    return null;
  }
}

async function set(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // AsyncStorage quota errors are non-fatal — silently ignore
  }
}

async function remove(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {}
}

// ─── Recent locations ─────────────────────────────────────────────────────────

async function saveRecentLocation(location: SavedLocation): Promise<void> {
  const existing = await getRecentLocations();
  // Deduplicate by id, then prepend, then cap at MAX_RECENT_LOCATIONS
  const updated = [
    location,
    ...existing.filter(l => l.id !== location.id),
  ].slice(0, MAX_RECENT_LOCATIONS);
  await set(STORAGE_KEYS.RECENT_LOCS, updated);
}

async function getRecentLocations(): Promise<SavedLocation[]> {
  return (await get<SavedLocation[]>(STORAGE_KEYS.RECENT_LOCS)) ?? [];
}

async function deleteRecentLocation(id: string): Promise<void> {
  const existing = await getRecentLocations();
  await set(STORAGE_KEYS.RECENT_LOCS, existing.filter(l => l.id !== id));
}

// ─── Favorites ────────────────────────────────────────────────────────────────

async function saveFavoriteLocation(
  location: SavedLocation,
  customName: string,
): Promise<void> {
  const existing = await getFavorites();
  const entry: SavedLocation = { ...location, name: customName, isFavorite: true };
  const updated = [entry, ...existing.filter(l => l.id !== location.id)];
  await set(STORAGE_KEYS.FAVORITES, updated);
}

async function getFavorites(): Promise<SavedLocation[]> {
  return (await get<SavedLocation[]>(STORAGE_KEYS.FAVORITES)) ?? [];
}

async function deleteFavorite(id: string): Promise<void> {
  const existing = await getFavorites();
  await set(STORAGE_KEYS.FAVORITES, existing.filter(l => l.id !== id));
}

// ─── Active alarm state (crash / background-kill recovery) ───────────────────

/**
 * Persist the active alarm before the app is backgrounded or killed.
 * On next launch, call restoreAlarmState() to check if tracking should resume.
 */
async function saveAlarmState(alarm: Alarm): Promise<void> {
  await set(STORAGE_KEYS.ACTIVE_ALARM, alarm);
}

/**
 * Returns the persisted alarm if one was active when the app last closed,
 * or null if nothing was running.
 */
async function restoreAlarmState(): Promise<Alarm | null> {
  return get<Alarm>(STORAGE_KEYS.ACTIVE_ALARM);
}

async function clearAlarmState(): Promise<void> {
  await remove(STORAGE_KEYS.ACTIVE_ALARM);
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const StorageService = {
  // primitives
  get,
  set,
  remove,

  // recents
  saveRecentLocation,
  getRecentLocations,
  deleteRecentLocation,

  // favorites (premium-ready)
  saveFavoriteLocation,
  getFavorites,
  deleteFavorite,

  // alarm state recovery
  saveAlarmState,
  restoreAlarmState,
  clearAlarmState,
};
