import type { DatabaseSync } from 'node:sqlite';

import { brandKey, createBrandDictionary, judgeBrand } from '../chain/judge';

import {
  initChainStore,
  loadBrandRecords,
  saveBrandCount,
  setNotChain,
  toChainKnowledge,
  type BrandRecord,
} from './chain-store';
import type { SqlDatabase, SqlValue } from './rules-store';

// rules-store.test.ts と同じく、Node の組み込みの SQLite で本物の SQL を通す
const { DatabaseSync: Database } = process.getBuiltinModule('node:sqlite') as typeof import('node:sqlite');

function adapter(db: DatabaseSync): SqlDatabase {
  return {
    async execAsync(source: string) {
      db.exec(source);
    },
    async runAsync(source: string, params: SqlValue[]) {
      return db.prepare(source).run(...params);
    },
    async getAllAsync<T>(source: string, params: SqlValue[]) {
      return db.prepare(source).all(...params) as T[];
    },
  };
}

let raw: DatabaseSync;
let db: SqlDatabase;

beforeEach(async () => {
  raw = new Database(':memory:');
  db = adapter(raw);
  await initChainStore(db);
});

afterEach(() => {
  raw.close();
});

describe('判定結果の保存と読み込み', () => {
  test('はじめは何も保存されていない', async () => {
    await expect(loadBrandRecords(db)).resolves.toEqual([]);
  });

  test('件数を保存して読み込むと、ブランド名、件数、時刻が変わらない', async () => {
    await saveBrandCount(db, 'テスト酒場', 37, 1_700_000_000_000);
    await saveBrandCount(db, 'まちの食堂', 0, 1_700_000_000_001);

    const records = await loadBrandRecords(db);

    expect(records).toEqual(
      expect.arrayContaining<BrandRecord>([
        { key: brandKey('テスト酒場'), brand: 'テスト酒場', count: 37, checkedAt: 1_700_000_000_000, notChain: false },
        { key: brandKey('まちの食堂'), brand: 'まちの食堂', count: 0, checkedAt: 1_700_000_000_001, notChain: false },
      ]),
    );
    expect(records).toHaveLength(2);
  });

  test('同じブランドの件数を保存し直すと上書きする。表記の揺れも同じブランドとして扱う', async () => {
    await saveBrandCount(db, 'テスト酒場', 37, 1);
    await saveBrandCount(db, 'てすと酒場', 40, 2);

    await expect(loadBrandRecords(db)).resolves.toEqual([
      { key: brandKey('テスト酒場'), brand: 'てすと酒場', count: 40, checkedAt: 2, notChain: false },
    ]);
  });

  test('「チェーンではない」の訂正を保存できる。件数がなくてもよい', async () => {
    await setNotChain(db, '鳥貴族', true);

    await expect(loadBrandRecords(db)).resolves.toEqual([
      { key: brandKey('鳥貴族'), brand: '鳥貴族', notChain: true },
    ]);
  });

  test('件数を保存し直しても、訂正は残る', async () => {
    await saveBrandCount(db, 'テスト酒場', 37, 1);
    await setNotChain(db, 'テスト酒場', true);
    await saveBrandCount(db, 'テスト酒場', 40, 2);

    const [record] = await loadBrandRecords(db);
    expect(record).toMatchObject({ count: 40, checkedAt: 2, notChain: true });
  });

  test('訂正を取り消しても、件数は残る', async () => {
    await saveBrandCount(db, 'テスト酒場', 37, 1);
    await setNotChain(db, 'テスト酒場', true);
    await setNotChain(db, 'テスト酒場', false);

    await expect(loadBrandRecords(db)).resolves.toEqual([
      { key: brandKey('テスト酒場'), brand: 'テスト酒場', count: 37, checkedAt: 1, notChain: false },
    ]);
  });

  test('引用符や記号を含むブランド名も保存できる', async () => {
    const brand = `Bar "O'Neil's"; DROP TABLE x`;
    await setNotChain(db, brand, true);

    const [record] = await loadBrandRecords(db);
    expect(record.brand).toBe(brand);
  });

  test('initChainStore を何度呼んでも保存したものは消えない', async () => {
    await saveBrandCount(db, 'テスト酒場', 37, 1);
    await initChainStore(db);

    await expect(loadBrandRecords(db)).resolves.toHaveLength(1);
  });
});

describe('toChainKnowledge', () => {
  test('保存した件数と訂正と辞書から、判定に使う情報を作る', () => {
    const records: BrandRecord[] = [
      { key: brandKey('テスト酒場'), brand: 'テスト酒場', count: 37, checkedAt: 1, notChain: false },
      { key: brandKey('焼肉'), brand: '焼肉', count: 3000, checkedAt: 1, notChain: true },
      { key: brandKey('鳥貴族'), brand: '鳥貴族', notChain: true },
    ];
    const k = toChainKnowledge(records, createBrandDictionary(['鳥貴族', 'スシロー']));

    expect(judgeBrand('テスト酒場', 5, k)).toEqual({ isChain: true, reason: 'count', count: 37 });
    expect(judgeBrand('焼肉', 5, k)).toEqual({ isChain: false, reason: 'corrected' });
    expect(judgeBrand('鳥貴族', 5, k)).toEqual({ isChain: false, reason: 'corrected' });
    expect(judgeBrand('スシロー', 5, k)).toEqual({ isChain: true, reason: 'dictionary' });
  });

  test('件数のない記録は件数として扱わない', () => {
    const records: BrandRecord[] = [{ key: brandKey('まちの食堂'), brand: 'まちの食堂', notChain: false }];
    const k = toChainKnowledge(records, createBrandDictionary([]));

    expect(k.counts.has(brandKey('まちの食堂'))).toBe(false);
  });
});
