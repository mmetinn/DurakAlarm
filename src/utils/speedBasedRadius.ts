/**
 * Returns the effective alarm radius in metres, expanded based on current
 * speed so faster vehicles get an earlier heads-up.
 *
 * Speed thresholds (km/h → m/s):
 *   < 10  km/h  (~2.8 m/s)  — on foot / stationary  → no expansion
 *   10-30 km/h  (~8.3 m/s)  — urban bus              → +200 m
 *   30-60 km/h (~16.7 m/s)  — metro / suburban       → +500 m
 *   > 60  km/h (~16.7 m/s)  — metrobüs / ferry       → +800 m
 */
export function effectiveRadius(baseRadiusM: number, speedMs: number): number {
  const kmh = Math.max(0, speedMs) * 3.6;

  if (kmh < 10)  return baseRadiusM;
  if (kmh < 30)  return baseRadiusM + 200;
  if (kmh < 60)  return baseRadiusM + 500;
  return baseRadiusM + 800;
}

/** Human-readable label shown in the status bar */
export function speedLabel(speedMs: number): string {
  const kmh = speedMs * 3.6;
  if (kmh < 10)  return 'Yaya';
  if (kmh < 30)  return 'Şehir içi';
  if (kmh < 60)  return 'Metro/Hızlı';
  return 'Metrobüs/Vapur';
}
