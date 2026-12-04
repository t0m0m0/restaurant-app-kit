import { brandKey } from '../chain/judge';
import type { ExclusionRule } from '../exclusion/types';

import {
  loadBrandRecordsFrom,
  loadRulesFrom,
  saveBrandCountTo,
  saveRulesTo,
  setNotChainIn,
  type KeyValueStorage,
} from './local-store';

/** localStorage の代わり。中身を直接見られるようにする */
function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  items: Map<string, string>;
} {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

const rules: ExclusionRule[] = [
  { id: 'r1', type: 'keyword', value: '居酒屋', enabled: true },
  { id: 'r2', type: 'shop_id', value: 'J000000001', label: 'テスト店', enabled: false },
  { id: 'r3', type: 'keyword', value: '激辛', enabled: true },
  { id: 'r4', type: 'chain', threshold: 5, enabled: true },
];

describe('Web 版の保存: 除外ルール', () => {
  test('保存して読み込むと、内容と順番が変わらない', () => {
    const storage = memoryStorage();

    saveRulesTo(storage, rules);

    expect(loadRulesFrom(storage)).toEqual(rules);
  });

  test('保存し直すと、前のルールのうち一覧にないものは消える', () => {
    const storage = memoryStorage();
    saveRulesTo(storage, rules);

    saveRulesTo(storage, [rules[2], rules[0]]);

    expect(loadRulesFrom(storage)).toEqual([rules[2], rules[0]]);
  });

  test('何も保存していなければ空の一覧を返す', () => {
    expect(loadRulesFrom(memoryStorage())).toEqual([]);
  });

  test('JSON として読めないときは、落ちずに空の一覧を返す', () => {
    const storage = memoryStorage();
    saveRulesTo(storage, rules);
    for (const key of storage.items.keys()) storage.items.set(key, '{壊れた');

    expect(loadRulesFrom(storage)).toEqual([]);
  });

  test('形の違う項目は飛ばし、読めるルールだけを返す', () => {
    const storage = memoryStorage();
    saveRulesTo(storage, rules);
    const [key] = [...storage.items.keys()];
    const saved = JSON.parse(storage.items.get(key)!) as unknown;
    const broken = Array.isArray(saved)
      ? [
          { id: 'x1', type: 'unknown', enabled: true },
          saved[0],
          'ただの文字列',
          { id: 'x2', type: 'keyword', enabled: true },
          saved[3],
        ]
      : saved;
    storage.items.set(key, JSON.stringify(broken));

    expect(loadRulesFrom(storage)).toEqual([rules[0], rules[3]]);
  });

  test('保存した値が配列でなければ空の一覧を返す', () => {
    const storage = memoryStorage();
    saveRulesTo(storage, rules);
    for (const key of storage.items.keys()) storage.items.set(key, JSON.stringify({ id: 'r1' }));

    expect(loadRulesFrom(storage)).toEqual([]);
  });
});

describe('Web 版の保存: 以前の形で保存したルール', () => {
  test('店名のルールはキーワードに、キーワードグループは単語ごとのキーワードになる', () => {
    const storage = memoryStorage();
    saveRulesTo(storage, []);
    const [key] = [...storage.items.keys()];
    storage.items.set(
      key,
      JSON.stringify([
        { id: 'n1', type: 'name_contains', value: '居酒屋', enabled: true },
        {
          id: 'g1',
          type: 'keyword_group',
          name: '辛いもの',
          words: ['激辛', '', '麻辣'],
          fields: ['name', 'genre.catch'],
          enabled: false,
        },
        { id: 's1', type: 'shop_id', value: 'J000000001', label: 'テスト店', enabled: true },
      ]),
    );

    expect(loadRulesFrom(storage)).toEqual([
      { id: 'n1', type: 'keyword', value: '居酒屋', enabled: true },
      { id: 'g1:0', type: 'keyword', value: '激辛', enabled: false },
      { id: 'g1:2', type: 'keyword', value: '麻辣', enabled: false },
      { id: 's1', type: 'shop_id', value: 'J000000001', label: 'テスト店', enabled: true },
    ]);
  });
});

describe('Web 版の保存: チェーン判定の結果', () => {
  test('件数を保存して読み込むと、件数と確かめた時刻が戻り、訂正はしていない状態になる', () => {
    const storage = memoryStorage();

    saveBrandCountTo(storage, '鳥貴族', 120, 1_700_000_000_000);

    expect(loadBrandRecordsFrom(storage)).toEqual([
      {
        key: brandKey('鳥貴族'),
        brand: '鳥貴族',
        count: 120,
        checkedAt: 1_700_000_000_000,
        notChain: false,
      },
    ]);
  });

  test('件数を保存し直しても、ユーザーの訂正は変わらない', () => {
    const storage = memoryStorage();
    setNotChainIn(storage, '個人店A', true);

    saveBrandCountTo(storage, '個人店A', 8, 1_700_000_000_000);

    const [record] = loadBrandRecordsFrom(storage);
    expect(record.notChain).toBe(true);
    expect(record.count).toBe(8);
  });

  test('訂正しても件数は変わらない。訂正は取り消せる', () => {
    const storage = memoryStorage();
    saveBrandCountTo(storage, '個人店A', 8, 1_700_000_000_000);

    setNotChainIn(storage, '個人店A', true);
    expect(loadBrandRecordsFrom(storage)[0]).toMatchObject({ count: 8, notChain: true });

    setNotChainIn(storage, '個人店A', false);
    expect(loadBrandRecordsFrom(storage)[0]).toMatchObject({ count: 8, notChain: false });
  });

  test('件数を確かめずに訂正だけしたブランドには、件数と時刻を入れない', () => {
    const storage = memoryStorage();

    setNotChainIn(storage, '個人店B', true);

    const [record] = loadBrandRecordsFrom(storage);
    expect(record).toEqual({ key: brandKey('個人店B'), brand: '個人店B', notChain: true });
  });

  test('表記の違うブランド名は同じブランドとして扱い、表記は最後に保存したものになる', () => {
    const storage = memoryStorage();
    saveBrandCountTo(storage, 'ＡＢＣ', 3, 1);

    saveBrandCountTo(storage, 'ABC', 4, 2);

    const records = loadBrandRecordsFrom(storage);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ key: brandKey('ABC'), brand: 'ABC', count: 4, checkedAt: 2 });
  });

  test('読み込むとブランド名(key)の順に並ぶ', () => {
    const storage = memoryStorage();
    saveBrandCountTo(storage, 'ささき', 1, 1);
    saveBrandCountTo(storage, 'あおき', 1, 1);
    saveBrandCountTo(storage, 'かとう', 1, 1);

    const keys = loadBrandRecordsFrom(storage).map((r) => r.key);
    expect(keys).toEqual([...keys].sort());
    expect(keys).toHaveLength(3);
  });

  test('何も保存していない、または JSON として読めないときは、落ちずに空の一覧を返す', () => {
    expect(loadBrandRecordsFrom(memoryStorage())).toEqual([]);

    const storage = memoryStorage();
    saveBrandCountTo(storage, '鳥貴族', 120, 1);
    for (const key of storage.items.keys()) storage.items.set(key, 'not json');
    expect(loadBrandRecordsFrom(storage)).toEqual([]);
  });

  test('形の違う項目は飛ばす', () => {
    const storage = memoryStorage();
    saveBrandCountTo(storage, '鳥貴族', 120, 1);
    const [key] = [...storage.items.keys()];
    const saved = JSON.parse(storage.items.get(key)!) as unknown;
    const valid = Array.isArray(saved) ? saved : Object.values(saved as object);
    storage.items.set(
      key,
      JSON.stringify([...valid, { brand: 'キーがない', notChain: false }, 42, null]),
    );

    expect(loadBrandRecordsFrom(storage).map((r) => r.brand)).toEqual(['鳥貴族']);
  });

  test('ルールとチェーン判定の結果は別の場所に保存し、互いに上書きしない', () => {
    const storage = memoryStorage();
    saveRulesTo(storage, rules);
    saveBrandCountTo(storage, '鳥貴族', 120, 1);

    expect(loadRulesFrom(storage)).toEqual(rules);
    expect(loadBrandRecordsFrom(storage)).toHaveLength(1);
  });
});
