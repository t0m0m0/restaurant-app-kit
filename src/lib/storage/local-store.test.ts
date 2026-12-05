import { brandKey } from '../chain/judge';
import type { ExclusionRule } from '../exclusion/types';

import {
  loadBrandRecordsFrom,
  loadRulesFrom,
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
  { id: 'r4', type: 'chain', enabled: true },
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

describe('Web 版の保存: チェーン判定の結果(訂正)', () => {
  test('訂正を保存して読み込むと、ブランド名と訂正だけが戻る', () => {
    const storage = memoryStorage();

    setNotChainIn(storage, '個人店B', true);

    expect(loadBrandRecordsFrom(storage)).toEqual([
      { key: brandKey('個人店B'), brand: '個人店B', notChain: true },
    ]);
  });

  test('訂正を取り消すと、一覧から消える', () => {
    const storage = memoryStorage();
    setNotChainIn(storage, '個人店A', true);

    setNotChainIn(storage, '個人店A', false);

    expect(loadBrandRecordsFrom(storage)).toEqual([]);
  });

  test('表記の違うブランド名は同じブランドとして扱い、表記は最後に保存したものになる', () => {
    const storage = memoryStorage();
    setNotChainIn(storage, 'ＡＢＣ', true);

    setNotChainIn(storage, 'ABC', true);

    expect(loadBrandRecordsFrom(storage)).toEqual([{ key: brandKey('ABC'), brand: 'ABC', notChain: true }]);
  });

  test('読み込むとブランド名(key)の順に並ぶ', () => {
    const storage = memoryStorage();
    for (const brand of ['ささき', 'あおき', 'かとう']) setNotChainIn(storage, brand, true);

    const keys = loadBrandRecordsFrom(storage).map((r) => r.key);
    expect(keys).toEqual([...keys].sort());
    expect(keys).toHaveLength(3);
  });

  test('何も保存していない、または JSON として読めないときは、落ちずに空の一覧を返す', () => {
    expect(loadBrandRecordsFrom(memoryStorage())).toEqual([]);

    const storage = memoryStorage();
    setNotChainIn(storage, '鳥貴族', true);
    for (const key of storage.items.keys()) storage.items.set(key, 'not json');
    expect(loadBrandRecordsFrom(storage)).toEqual([]);
  });

  test('形の違う項目は飛ばす', () => {
    const storage = memoryStorage();
    setNotChainIn(storage, '鳥貴族', true);
    const [key] = [...storage.items.keys()];
    const saved = JSON.parse(storage.items.get(key)!) as unknown;
    const valid = Array.isArray(saved) ? saved : Object.values(saved as object);
    storage.items.set(key, JSON.stringify([...valid, { brand: 'キーがない', notChain: true }, 42, null]));

    expect(loadBrandRecordsFrom(storage).map((r) => r.brand)).toEqual(['鳥貴族']);
  });

  test('以前の版が保存した件数だけの記録は読み込まない。件数は戻さない', () => {
    const storage = memoryStorage();
    setNotChainIn(storage, '鳥貴族', true);
    const [key] = [...storage.items.keys()];
    const saved = JSON.parse(storage.items.get(key)!) as unknown[];
    storage.items.set(
      key,
      JSON.stringify([
        ...saved,
        { key: 'a', brand: 'テスト酒場', count: 37, checkedAt: 1, notChain: false },
        { key: 'b', brand: '個人店', count: 3, checkedAt: 1, notChain: true },
      ]),
    );

    expect(loadBrandRecordsFrom(storage)).toEqual([
      { key: brandKey('鳥貴族'), brand: '鳥貴族', notChain: true },
      { key: 'b', brand: '個人店', notChain: true },
    ]);
  });

  test('ルールとチェーン判定の結果は別の場所に保存し、互いに上書きしない', () => {
    const storage = memoryStorage();
    saveRulesTo(storage, rules);
    setNotChainIn(storage, '鳥貴族', true);

    expect(loadRulesFrom(storage)).toEqual(rules);
    expect(loadBrandRecordsFrom(storage)).toHaveLength(1);
  });
});

describe('Web 版の保存: しきい値を持つ以前のチェーン店のルール', () => {
  test('threshold は捨てて、チェーン店のルールとして読み込む', () => {
    const storage = memoryStorage();
    saveRulesTo(storage, [{ id: 'c1', type: 'chain', threshold: 10, enabled: false } as unknown as ExclusionRule]);

    expect(loadRulesFrom(storage)).toEqual([{ id: 'c1', type: 'chain', enabled: false }]);
  });
});
