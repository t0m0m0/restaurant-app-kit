import type { DatabaseSync } from 'node:sqlite';

import type { ExclusionRule } from '../exclusion/types';

import { initRuleStore, loadRules, saveRules, type SqlDatabase, type SqlValue } from './rules-store';

// テストでは expo-sqlite の代わりに Node の組み込みの SQLite を使い、本物の SQL で確かめる。
// node:sqlite は jest の resolver が知らないので getBuiltinModule で読む
const { DatabaseSync: Database } = process.getBuiltinModule('node:sqlite') as typeof import('node:sqlite');

/** expo-sqlite の SQLiteDatabase と同じ形のメソッドを、node:sqlite で作る */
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
  await initRuleStore(db);
});

afterEach(() => {
  raw.close();
});

const rules: ExclusionRule[] = [
  { id: 'n1', type: 'name_contains', value: '居酒屋', enabled: true },
  { id: 's1', type: 'shop_id', value: 'J001234567', label: '駅前の店(もう行かない)', enabled: false },
  {
    id: 'g1',
    type: 'keyword_group',
    name: '鍋もの 🍲',
    words: ['もつ鍋', 'しゃぶしゃぶ', 'ｷﾑﾁ', "it's \"quoted\""],
    fields: ['name', 'genre.catch'],
    enabled: true,
  },
  { id: 'g2', type: 'keyword_group', name: '空のグループ', words: [], fields: [], enabled: false },
  { id: 'c1', type: 'chain', threshold: 5, enabled: false },
];

describe('除外ルールの保存と読み込み', () => {
  test('保存して読み込むと、すべての種類のルールの内容が変わらない', async () => {
    await saveRules(db, rules);

    await expect(loadRules(db)).resolves.toEqual(rules);
  });

  test('保存したときの順で読み込む', async () => {
    const reordered = [rules[3], rules[0], rules[4], rules[2], rules[1]];

    await saveRules(db, reordered);

    expect((await loadRules(db)).map((r) => r.id)).toEqual(['g2', 'n1', 'c1', 'g1', 's1']);
  });

  test('何も保存していなければ空の一覧を読む', async () => {
    await expect(loadRules(db)).resolves.toEqual([]);
  });

  test('保存し直すと前の内容を置き換え、一覧にないルールは消える', async () => {
    await saveRules(db, rules);
    const edited: ExclusionRule[] = [
      { id: 'n1', type: 'name_contains', value: 'バー', enabled: false },
      { ...(rules[2] as Extract<ExclusionRule, { type: 'keyword_group' }>), words: ['もつ鍋'] },
    ];

    await saveRules(db, edited);

    await expect(loadRules(db)).resolves.toEqual(edited);
  });

  test('空の一覧を保存すると、すべて消える', async () => {
    await saveRules(db, rules);

    await saveRules(db, []);

    await expect(loadRules(db)).resolves.toEqual([]);
  });

  test('initRuleStore を何度呼んでも、保存した内容は消えない', async () => {
    await saveRules(db, rules);

    await initRuleStore(db);

    await expect(loadRules(db)).resolves.toEqual(rules);
  });

  test('保存して読み込んだルールは、渡したオブジェクトとは別のもの', async () => {
    const input = structuredClone(rules);
    await saveRules(db, input);

    const loaded = await loadRules(db);
    (input[2] as Extract<ExclusionRule, { type: 'keyword_group' }>).words.push('あとから足した単語');

    expect(loaded).toEqual(rules);
  });
});
