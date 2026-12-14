import { distanceMeters, distanceToShop, formatDistance } from './distance';

describe('distanceMeters: 2点の直線距離', () => {
  test('同じ点は 0m', () => {
    expect(distanceMeters({ lat: 35.6909, lng: 139.7033 }, { lat: 35.6909, lng: 139.7033 })).toBe(0);
  });

  test('緯度が 0.001 度ちがう2点は約 111m', () => {
    const d = distanceMeters({ lat: 35.0, lng: 139.0 }, { lat: 35.001, lng: 139.0 });
    expect(Math.abs(d - 111.19)).toBeLessThan(1);
  });

  test('北緯35度で経度が 0.01 度ちがう2点は約 911m', () => {
    const d = distanceMeters({ lat: 35.0, lng: 139.0 }, { lat: 35.0, lng: 139.01 });
    expect(Math.abs(d - 910.85)).toBeLessThan(1);
  });

  test('向きを入れ替えても同じ距離', () => {
    const a = { lat: 35.6909, lng: 139.7033 };
    const b = { lat: 35.6895, lng: 139.6917 };
    expect(distanceMeters(a, b)).toBeCloseTo(distanceMeters(b, a), 6);
  });
});

describe('distanceToShop: 現在地から店までの距離', () => {
  const origin = { lat: 35.0, lng: 139.0 };

  test('店の lat と lng があれば距離を返す', () => {
    const d = distanceToShop(origin, { lat: 35.001, lng: 139.0 });
    expect(d).toBeDefined();
    expect(Math.abs((d as number) - 111.19)).toBeLessThan(1);
  });

  test.each([
    ['lat がない', { lng: 139.0 }],
    ['lng がない', { lat: 35.0 }],
    ['どちらもない', {}],
  ])('%s: 距離を出さない(undefined)', (_label, shop) => {
    expect(distanceToShop(origin, shop)).toBeUndefined();
  });
});

describe('formatDistance: 距離の表示と読み上げ', () => {
  test.each([
    [0, '現在地から 0m', '現在地から直線で0メートル'],
    [994, '現在地から 990m', '現在地から直線で990メートル'],
    [995, '現在地から 1.0km', '現在地から直線で1.0キロメートル'],
    [999, '現在地から 1.0km', '現在地から直線で1.0キロメートル'],
    [1000, '現在地から 1.0km', '現在地から直線で1.0キロメートル'],
    [1249, '現在地から 1.2km', '現在地から直線で1.2キロメートル'],
    [1250, '現在地から 1.3km', '現在地から直線で1.3キロメートル'],
  ])('%sm は「%s」、読み上げは「%s」', (meters, text, accessibilityLabel) => {
    expect(formatDistance(meters)).toEqual({ text, accessibilityLabel });
  });
});
