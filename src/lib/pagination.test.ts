import type { SearchResponse } from './api-types';
import { loadBatch, MAX_PAGES_PER_LOAD, MIN_KEPT_PER_LOAD, type PageFetcher } from './pagination';
import type { Shop } from './shop';

const PAGE_SIZE = 100;

/**
 * 検索プロキシの代わり。total 件の店を PAGE_SIZE 件ずつ返す。
 * keepPerPage: 各ページの先頭から何件を「絞り込みのあとに残る店」にするか
 */
function fakeSearch(total: number, keepPerPage: number) {
  const fetchPage = jest.fn<Promise<SearchResponse>, [number]>(async (start) => {
    const shops: Shop[] = [];
    for (let n = start; n <= Math.min(start + PAGE_SIZE - 1, total); n++) {
      const keep = n - start < keepPerPage;
      shops.push({ id: `s${n}`, name: keep ? `keep${n}` : `drop${n}`, genre: {} });
    }
    return { shops, resultsAvailable: total, resultsReturned: shops.length, resultsStart: start };
  });
  return fetchPage;
}

const countKept = (shops: Shop[]) => shops.filter((s) => s.name.startsWith('keep')).length;

const startsOf = (fetchPage: jest.Mock) => fetchPage.mock.calls.map(([start]) => start);

test('しきい値は20件、ページの上限は5', () => {
  expect(MIN_KEPT_PER_LOAD).toBe(20);
  expect(MAX_PAGES_PER_LOAD).toBe(5);
});

describe('loadBatch: 1回の読み込み', () => {
  test('1ページ目で20件以上残れば、1ページだけ取る', async () => {
    const fetchPage = fakeSearch(1000, 20);

    const batch = await loadBatch(fetchPage, { start: 1, countKept });

    expect(startsOf(fetchPage)).toEqual([1]);
    expect(batch.starts).toEqual([1]);
    expect(batch.shops).toHaveLength(100);
    expect(batch.nextStart).toBe(101);
    expect(batch.resultsAvailable).toBe(1000);
  });

  test('残りが20件未満なら次のページを取り、20件以上になったら止める', async () => {
    // 1ページあたり8件残る。3ページで24件
    const fetchPage = fakeSearch(1000, 8);

    const batch = await loadBatch(fetchPage, { start: 1, countKept });

    expect(startsOf(fetchPage)).toEqual([1, 101, 201]);
    expect(batch.shops).toHaveLength(300);
    expect(countKept(batch.shops)).toBe(24);
    expect(batch.nextStart).toBe(301);
  });

  test('ちょうど20件残ったら、それ以上取らない', async () => {
    const fetchPage = fakeSearch(1000, 10);

    const batch = await loadBatch(fetchPage, { start: 1, countKept });

    expect(startsOf(fetchPage)).toEqual([1, 101]);
    expect(batch.nextStart).toBe(201);
  });

  test('20件に届かなくても、5ページで打ち切る', async () => {
    const fetchPage = fakeSearch(10000, 1);

    const batch = await loadBatch(fetchPage, { start: 1, countKept });

    expect(startsOf(fetchPage)).toEqual([1, 101, 201, 301, 401]);
    expect(batch.starts).toEqual([1, 101, 201, 301, 401]);
    expect(batch.shops).toHaveLength(500);
    expect(batch.nextStart).toBe(501);
  });

  test('総件数まで取り終えたら、20件に届かなくてもそれ以上取らない', async () => {
    const fetchPage = fakeSearch(150, 0);

    const batch = await loadBatch(fetchPage, { start: 1, countKept });

    expect(startsOf(fetchPage)).toEqual([1, 101]);
    expect(batch.shops).toHaveLength(150);
    expect(batch.nextStart).toBeNull();
  });

  test('総件数がちょうど1ページ分なら、1ページで終わる', async () => {
    const fetchPage = fakeSearch(100, 0);

    const batch = await loadBatch(fetchPage, { start: 1, countKept });

    expect(startsOf(fetchPage)).toEqual([1]);
    expect(batch.nextStart).toBeNull();
  });

  test('0件なら1回だけ呼んで終わる', async () => {
    const fetchPage = fakeSearch(0, 0);

    const batch = await loadBatch(fetchPage, { start: 1, countKept });

    expect(startsOf(fetchPage)).toEqual([1]);
    expect(batch.shops).toEqual([]);
    expect(batch.resultsAvailable).toBe(0);
    expect(batch.nextStart).toBeNull();
  });

  test('総件数より前でも、ページが空ならそれ以上取らない(取り続けないため)', async () => {
    const fetchPage: PageFetcher = jest.fn(async (start) => ({
      shops: [],
      resultsAvailable: 500,
      resultsReturned: 0,
      resultsStart: start,
    }));

    const batch = await loadBatch(fetchPage, { start: 1, countKept });

    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(batch.nextStart).toBeNull();
  });

  test('ページの取得に失敗したら、その失敗を返す', async () => {
    const fetchPage: PageFetcher = jest.fn(async () => {
      throw new Error('upstream');
    });

    await expect(loadBatch(fetchPage, { start: 1, countKept })).rejects.toThrow('upstream');
  });
});

describe('loadBatch: 続きの読み込み', () => {
  test('前回の読み込みの続きのページから始まる', async () => {
    const fetchPage = fakeSearch(10000, 1);

    const first = await loadBatch(fetchPage, { start: 1, countKept });
    fetchPage.mockClear();
    const second = await loadBatch(fetchPage, { start: first.nextStart!, countKept });

    expect(first.nextStart).toBe(501);
    expect(startsOf(fetchPage)).toEqual([501, 601, 701, 801, 901]);
    expect(second.shops[0].id).toBe('s501');
    expect(second.nextStart).toBe(1001);
  });

  test('続きの読み込みでも、20件未満なら追加し、5ページで打ち切る', async () => {
    const fetchPage = fakeSearch(10000, 8);

    const first = await loadBatch(fetchPage, { start: 1, countKept });
    fetchPage.mockClear();
    const second = await loadBatch(fetchPage, { start: first.nextStart!, countKept });

    expect(startsOf(fetchPage)).toEqual([301, 401, 501]);
    expect(second.nextStart).toBe(601);
  });

  test('残る件数は、その読み込みで取った店だけで数える', async () => {
    const fetchPage = fakeSearch(10000, 8);
    const seen: string[][] = [];
    const spyCount = (shops: Shop[]) => {
      seen.push(shops.map((s) => s.id));
      return countKept(shops);
    };

    await loadBatch(fetchPage, { start: 301, countKept: spyCount });

    for (const idsSeen of seen) {
      expect(idsSeen.every((id) => Number(id.slice(1)) >= 301)).toBe(true);
    }
  });

  test('続きで総件数まで取り終えたら、次はない', async () => {
    const fetchPage = fakeSearch(650, 0);

    const first = await loadBatch(fetchPage, { start: 1, countKept });
    const second = await loadBatch(fetchPage, { start: first.nextStart!, countKept });

    expect(first.nextStart).toBe(501);
    expect(second.starts).toEqual([501, 601]);
    expect(second.shops).toHaveLength(150);
    expect(second.nextStart).toBeNull();
  });
});
