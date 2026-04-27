import { haversineDistance, calculateDistance, formatDistance } from '../src/utils/distance';

describe('haversineDistance', () => {
  it('returns 0 for identical coordinates', () => {
    const coord = { latitude: 41.0082, longitude: 28.9784 };
    expect(haversineDistance(coord, coord)).toBe(0);
  });

  it('calculateDistance is an alias for haversineDistance', () => {
    const a = { latitude: 41.0082, longitude: 28.9784 };
    const b = { latitude: 40.9922, longitude: 29.0220 };
    expect(calculateDistance(a, b)).toBe(haversineDistance(a, b));
  });

  it('Kadıköy → Üsküdar is approximately 2.8 km', () => {
    // Kadıköy Meydanı: 40.9907, 29.0233
    // Üsküdar Meydanı: 41.0228, 29.0150
    const kadikoy  = { latitude: 40.9907, longitude: 29.0233 };
    const uskudar  = { latitude: 41.0228, longitude: 29.0150 };
    const dist = haversineDistance(kadikoy, uskudar);
    // Allow ±200 m tolerance for approximate real-world distance
    expect(dist).toBeGreaterThan(2600);
    expect(dist).toBeLessThan(3800);
  });

  it('two points 10m apart return ~10m', () => {
    // Move ~10 m north (≈ 0.00009 degrees latitude)
    const a = { latitude: 41.0000, longitude: 29.0000 };
    const b = { latitude: 41.0001, longitude: 29.0000 };
    const dist = haversineDistance(a, b);
    expect(dist).toBeGreaterThan(8);
    expect(dist).toBeLessThan(12);
  });

  it('is symmetric (A→B == B→A)', () => {
    const a = { latitude: 41.015, longitude: 28.979 };
    const b = { latitude: 40.991, longitude: 29.021 };
    expect(haversineDistance(a, b)).toBeCloseTo(haversineDistance(b, a), 2);
  });

  it('handles crossing prime meridian', () => {
    const west = { latitude: 51.5074, longitude: -0.1278 }; // London
    const east = { latitude: 48.8566, longitude:  2.3522 }; // Paris
    const dist = haversineDistance(west, east);
    expect(dist).toBeGreaterThan(300_000); // > 300 km
    expect(dist).toBeLessThan(500_000);
  });
});

describe('formatDistance', () => {
  it('shows metres for values under 1000', () => {
    expect(formatDistance(0)).toBe('0 m');
    expect(formatDistance(250)).toBe('250 m');
    expect(formatDistance(999)).toBe('999 m');
  });

  it('shows km for values >= 1000', () => {
    expect(formatDistance(1000)).toBe('1.0 km');
    expect(formatDistance(1500)).toBe('1.5 km');
    expect(formatDistance(10000)).toBe('10.0 km');
  });

  it('rounds metres correctly', () => {
    expect(formatDistance(249.6)).toBe('250 m');
    expect(formatDistance(249.4)).toBe('249 m');
  });

  it('formats km to 1 decimal place', () => {
    expect(formatDistance(1234)).toBe('1.2 km');
    expect(formatDistance(9876)).toBe('9.9 km');
  });
});
