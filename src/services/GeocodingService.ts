import type { Coordinates } from '../types';

export interface GeocodingResult {
  id: string;
  name: string;
  fullAddress: string;
  coordinates: Coordinates;
}

const BASE_URL = 'https://nominatim.openstreetmap.org';
const HEADERS  = { 'Accept-Language': 'tr', 'User-Agent': 'DurakAlarm/1.0' };

export async function searchAddress(query: string): Promise<GeocodingResult[]> {
  if (query.trim().length < 3) return [];

  const params = new URLSearchParams({
    q:            query,
    format:       'json',
    countrycodes: 'tr',
    limit:        '6',
    addressdetails: '1',
  });

  const res = await fetch(`${BASE_URL}/search?${params}`, { headers: HEADERS });
  if (!res.ok) throw new Error('Geocoding request failed');

  const data: any[] = await res.json();
  return data.map(item => ({
    id:          String(item.place_id),
    name:        item.namedetails?.name ?? item.name ?? item.display_name.split(',')[0],
    fullAddress: item.display_name,
    coordinates: { latitude: parseFloat(item.lat), longitude: parseFloat(item.lon) },
  }));
}

export async function reverseGeocode(coords: Coordinates): Promise<string> {
  const params = new URLSearchParams({
    lat:    String(coords.latitude),
    lon:    String(coords.longitude),
    format: 'json',
    zoom:   '18',
  });

  const res = await fetch(`${BASE_URL}/reverse?${params}`, { headers: HEADERS });
  if (!res.ok) return 'Seçili Nokta';

  const data = await res.json();
  // Return neighbourhood / road / district — something short and meaningful
  const addr = data.address ?? {};
  return (
    addr.amenity ??
    addr.road ??
    addr.neighbourhood ??
    addr.suburb ??
    addr.district ??
    data.display_name?.split(',')[0] ??
    'Seçili Nokta'
  );
}
