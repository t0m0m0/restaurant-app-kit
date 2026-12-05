import type { DatabaseSync } from 'node:sqlite';

import { brandKey, createBrandDictionary, judgeBrand } from '../chain/judge';

import {
  initChainStore,
  loadBrandRecords,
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

describe('訂正の保存と読み込み', () => {
  test('はじめは何も保存されていない', async () => {
    await expect(loadBrandRecords(db)).resolves.toEqual([]);
  });

  test('「チェーンではない」の訂正を保存して読み込める', async () => {
    await setNotChain(db, '鳥貴族', true);

    await expect(loadBrandRecords(db)).resolves.toEqual([
      { key: brandKey('鳥貴族'), brand: '鳥貴族', notChain: true },
    ]);
  });

  test('訂正を取り消すと、一覧から消える', async () => {
    await setNotChain(db, '鳥貴族', true);
    await setNotChain(db, '鳥貴族', false);

    await expect(loadBrandRecords(db)).resolves.toEqual([]);
  });

  test('表記の揺れは同じブランドとして扱い、表記は最後のものになる', async () => {
    await setNotChain(db, 'テスト酒場', true);
    await setNotChain(db, 'てすと酒場', true);

    await expect(loadBrandRecords(db)).resolves.toEqual([
      { key: brandKey('テスト酒場'), brand: 'てすと酒場', notChain: true },
    ]);
  });

  test('引用符や記号を含むブランド名も保存できる', async () => {
    const brand = `Bar "O'Neil's"; DROP TABLE x`;
    await setNotChain(db, brand, true);

    const [record] = await loadBrandRecords(db);
    expect(record.brand).toBe(brand);
  });

  test('initChainStore を何度呼んでも保存したものは消えない', async () => {
    await setNotChain(db, '鳥貴族', true);
    await initChainStore(db);

    await expect(loadBrandRecords(db)).resolves.toHaveLength(1);
  });

  test('以前の版が保存した件数だけの記録は、読み込まない。件数は読み込んだ記録に残らない', async () => {
    raw.exec(
      "INSERT INTO brand_verdicts (key, brand, count, checked_at, not_chain) VALUES ('a', 'テスト酒場', 37, 1, 0), ('b', '鳥貴族', 5, 1, 1)",
    );

    await expect(loadBrandRecords(db)).resolves.toEqual([{ key: 'b', brand: '鳥貴族', notChain: true }]);
  });
});

describe('toChainKnowledge', () => {
  test('保存した訂正と辞書から、判定に使う情報を作る', () => {
    const records: BrandRecord[] = [
      { key: brandKey('焼肉'), brand: '焼肉', notChain: true },
      { key: brandKey('鳥貴族'), brand: '鳥貴族', notChain: true },
    ];
    const k = toChainKnowledge(records, createBrandDictionary(['鳥貴族', 'スシロー']));

    expect(judgeBrand('焼肉', k)).toEqual({ isChain: false, reason: 'corrected' });
    expect(judgeBrand('鳥貴族', k)).toEqual({ isChain: false, reason: 'corrected' });
    expect(judgeBrand('スシロー', k)).toEqual({ isChain: true, reason: 'dictionary' });
  });
});
