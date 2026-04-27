import { effectiveRadius, speedLabel } from '../src/utils/speedBasedRadius';

const BASE = 500; // metres

describe('effectiveRadius', () => {
  it('returns base radius for stationary / walking speeds (< 10 km/h)', () => {
    expect(effectiveRadius(BASE, 0)).toBe(BASE);           // stationary
    expect(effectiveRadius(BASE, 1)).toBe(BASE);           // ~3.6 km/h
    expect(effectiveRadius(BASE, 2.7)).toBe(BASE);         // ~9.7 km/h — just under threshold
  });

  it('adds 200 m for urban bus speeds (10–30 km/h)', () => {
    expect(effectiveRadius(BASE, 2.78)).toBe(BASE + 200);  // 10.0 km/h
    expect(effectiveRadius(BASE, 5)).toBe(BASE + 200);     // 18.0 km/h
    expect(effectiveRadius(BASE, 8.3)).toBe(BASE + 200);   // ~29.9 km/h
  });

  it('adds 500 m for metro / suburban speeds (30–60 km/h)', () => {
    expect(effectiveRadius(BASE, 8.34)).toBe(BASE + 500);  // ~30.0 km/h
    expect(effectiveRadius(BASE, 13)).toBe(BASE + 500);    // ~46.8 km/h
    expect(effectiveRadius(BASE, 16.6)).toBe(BASE + 500);  // ~59.8 km/h
  });

  it('adds 800 m for metrobüs / ferry speeds (> 60 km/h)', () => {
    expect(effectiveRadius(BASE, 16.68)).toBe(BASE + 800); // ~60.0 km/h
    expect(effectiveRadius(BASE, 25)).toBe(BASE + 800);    // 90 km/h
    expect(effectiveRadius(BASE, 40)).toBe(BASE + 800);    // 144 km/h
  });

  it('works correctly with different base radii', () => {
    expect(effectiveRadius(200, 5)).toBe(200 + 200);
    expect(effectiveRadius(1000, 20)).toBe(1000 + 500);
  });

  it('clamps negative speed to walking tier', () => {
    // Negative speed can come from GPS glitches; should behave like 0
    expect(effectiveRadius(BASE, -1)).toBe(BASE);
  });
});

describe('speedLabel', () => {
  it('labels 0 m/s as Yaya', () => {
    expect(speedLabel(0)).toBe('Yaya');
    expect(speedLabel(2)).toBe('Yaya');
  });

  it('labels 10–30 km/h as Şehir içi', () => {
    expect(speedLabel(3)).toBe('Şehir içi');   // ~10.8 km/h
    expect(speedLabel(7)).toBe('Şehir içi');   // ~25.2 km/h
  });

  it('labels 30–60 km/h as Metro/Hızlı', () => {
    expect(speedLabel(9)).toBe('Metro/Hızlı');  // ~32.4 km/h
    expect(speedLabel(15)).toBe('Metro/Hızlı'); // ~54 km/h
  });

  it('labels > 60 km/h as Metrobüs/Vapur', () => {
    expect(speedLabel(17)).toBe('Metrobüs/Vapur'); // ~61.2 km/h
    expect(speedLabel(30)).toBe('Metrobüs/Vapur'); // 108 km/h
  });
});
