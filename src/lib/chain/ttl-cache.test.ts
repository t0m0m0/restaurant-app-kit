import { createTtlCache } from './ttl-cache';

const HOUR = 60 * 60 * 1000;

function clock(start = 1_700_000_000_000) {
  let t = start;
  return {
    now: () => t,
    advance(ms: number) {
      t += ms;
    },
  };
}

describe('createTtlCache', () => {
  test('入れた値を期限内なら返す', () => {
    const c = clock();
    const cache = createTtlCache<number>({ ttlMs: 24 * HOUR, now: c.now });

    cache.set('テスト酒場', 37);
    c.advance(24 * HOUR - 1);

    expect(cache.get('テスト酒場')).toBe(37);
  });

  test('入れてから期限が来たら捨てる', () => {
    const c = clock();
    const cache = createTtlCache<number>({ ttlMs: 24 * HOUR, now: c.now });

    cache.set('テスト酒場', 37);
    c.advance(24 * HOUR);

    expect(cache.get('テスト酒場')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  test('入れ直すと期限が延びる', () => {
    const c = clock();
    const cache = createTtlCache<number>({ ttlMs: 24 * HOUR, now: c.now });

    cache.set('テスト酒場', 37);
    c.advance(20 * HOUR);
    cache.set('テスト酒場', 38);
    c.advance(20 * HOUR);

    expect(cache.get('テスト酒場')).toBe(38);
  });

  test('読んでも期限は延びない', () => {
    const c = clock();
    const cache = createTtlCache<number>({ ttlMs: 24 * HOUR, now: c.now });

    cache.set('テスト酒場', 37);
    c.advance(20 * HOUR);
    cache.get('テスト酒場');
    c.advance(4 * HOUR);

    expect(cache.get('テスト酒場')).toBeUndefined();
  });

  test('値が 0 でも期限内なら返す', () => {
    const cache = createTtlCache<number>({ ttlMs: HOUR, now: clock().now });

    cache.set('まちの食堂', 0);

    expect(cache.get('まちの食堂')).toBe(0);
  });

  test('件数の上限を超えたら古いものから捨てる', () => {
    const c = clock();
    const cache = createTtlCache<number>({ ttlMs: 24 * HOUR, now: c.now, maxEntries: 2 });

    cache.set('a', 1);
    c.advance(1);
    cache.set('b', 2);
    c.advance(1);
    cache.set('c', 3);

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });

  test('時計を渡さなければ Date.now を使う', () => {
    jest.useFakeTimers({ now: 1_700_000_000_000 });
    try {
      const cache = createTtlCache<number>({ ttlMs: 24 * HOUR });
      cache.set('テスト酒場', 37);

      jest.setSystemTime(1_700_000_000_000 + 24 * HOUR - 1);
      expect(cache.get('テスト酒場')).toBe(37);

      jest.setSystemTime(1_700_000_000_000 + 24 * HOUR);
      expect(cache.get('テスト酒場')).toBeUndefined();
    } finally {
      jest.useRealTimers();
    }
  });
});
