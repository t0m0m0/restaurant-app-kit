import type { Shop } from '../shop';

import { applyExclusions } from './apply';
import type { ExclusionRule, KeywordField } from './types';

function shop(id: string, fields: Partial<Omit<Shop, 'id'>> = {}): Shop {
  return { id, name: `店${id}`, genre: {}, ...fields };
}

function nameContains(id: string, value: string, enabled = true): ExclusionRule {
  return { id, type: 'name_contains', value, enabled };
}

function shopId(id: string, value: string, enabled = true): ExclusionRule {
  return { id, type: 'shop_id', value, label: `ラベル${value}`, enabled };
}

function keywordGroup(
  id: string,
  words: string[],
  fields: KeywordField[] = ['name', 'catch', 'genre.catch', 'genre.name'],
  enabled = true,
): ExclusionRule {
  return { id, type: 'keyword_group', name: `グループ${id}`, words, fields, enabled };
}

const ids = (shops: Shop[]) => shops.map((s) => s.id);

describe('applyExclusions: name_contains', () => {
  const shops = [
    shop('a', { name: '大衆居酒屋 みなと 新宿店' }),
    shop('b', { name: 'ビストロ 青山' }),
    shop('c', { name: 'いざかや はなこ' }),
  ];

  test('店名に文字列を含む店を外す', () => {
    const { kept, excluded } = applyExclusions(shops, [nameContains('r1', '居酒屋')]);

    expect(ids(kept)).toEqual(['b', 'c']);
    expect(excluded).toEqual([{ shop: shops[0], ruleIds: ['r1'] }]);
  });

  test('正規化してから比べる(カタカナのルールがひらがなの店名に当たる)', () => {
    const { excluded } = applyExclusions(shops, [nameContains('r1', 'イザカヤ')]);

    expect(excluded.map((e) => e.shop.id)).toEqual(['c']);
  });

  test('正規化してから比べる(全角と半角、空白の違いを無視する)', () => {
    const target = [shop('d', { name: 'ＢＡＲ ＫＩＴＥ 渋谷' })];

    const { excluded } = applyExclusions(target, [nameContains('r1', 'BARKITE')]);

    expect(excluded.map((e) => e.shop.id)).toEqual(['d']);
  });

  test('店名以外のフィールドは見ない', () => {
    const target = [shop('e', { name: 'ビストロ 青山', catch: '居酒屋使いもできます', genre: { name: '居酒屋' } })];

    const { kept, excluded } = applyExclusions(target, [nameContains('r1', '居酒屋')]);

    expect(ids(kept)).toEqual(['e']);
    expect(excluded).toEqual([]);
  });

  test('空や空白だけの文字列のルールでは何も外さない', () => {
    const { kept } = applyExclusions(shops, [nameContains('r1', ''), nameContains('r2', ' 　')]);

    expect(ids(kept)).toEqual(['a', 'b', 'c']);
  });
});

describe('applyExclusions: shop_id', () => {
  const shops = [shop('J001'), shop('J0012'), shop('J002')];

  test('店舗IDが完全に一致する店だけを外す', () => {
    const { kept, excluded } = applyExclusions(shops, [shopId('r1', 'J001')]);

    expect(ids(kept)).toEqual(['J0012', 'J002']);
    expect(excluded).toEqual([{ shop: shops[0], ruleIds: ['r1'] }]);
  });

  test('店名に店舗IDの文字列が含まれていても外さない', () => {
    const target = [shop('J999', { name: 'J001 という名前の店' })];

    const { kept } = applyExclusions(target, [shopId('r1', 'J001')]);

    expect(ids(kept)).toEqual(['J999']);
  });
});

describe('applyExclusions: keyword_group', () => {
  const byName = shop('a', { name: 'もつ鍋 ひろし' });
  const byCatch = shop('b', { name: '和食 さくら', catch: '名物のもつ鍋をどうぞ' });
  const byGenreCatch = shop('c', { name: '炉端 たけ', genre: { catch: '焼き鳥と煮込み' } });
  const byGenreName = shop('d', { name: 'カフェ うみ', genre: { name: 'カフェ・スイーツ' } });
  const none = shop('e', {
    name: 'イタリアン ルナ',
    catch: 'パスタが自慢',
    genre: { name: 'イタリアン', catch: '手打ちパスタ' },
  });
  const shops = [byName, byCatch, byGenreCatch, byGenreName, none];

  test('選んだフィールドのどれかに、束のどれかの単語を含む店を外す', () => {
    const rule = keywordGroup('g1', ['もつ鍋', '焼き鳥', 'スイーツ']);

    const { kept, excluded } = applyExclusions(shops, [rule]);

    expect(ids(kept)).toEqual(['e']);
    expect(excluded.map((e) => e.shop.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  test.each<[KeywordField, string]>([
    ['name', 'a'],
    ['catch', 'b'],
    ['genre.catch', 'c'],
    ['genre.name', 'd'],
  ])('フィールドを %s だけにすると、そのフィールドだけを見る', (field, expectedId) => {
    const rule = keywordGroup('g1', ['もつ鍋', '焼き鳥', 'スイーツ'], [field]);

    const { excluded } = applyExclusions(shops, [rule]);

    expect(excluded.map((e) => e.shop.id)).toEqual([expectedId]);
  });

  test('選んでいないフィールドに単語があっても外さない', () => {
    const rule = keywordGroup('g1', ['もつ鍋'], ['genre.name', 'genre.catch']);

    const { kept } = applyExclusions([byName, byCatch], [rule]);

    expect(ids(kept)).toEqual(['a', 'b']);
  });

  test('単語も正規化してから比べる', () => {
    const rule = keywordGroup('g1', ['モツ ナベ'], ['name']);
    const target = [shop('f', { name: 'もつなべ 太郎' })];

    const { excluded } = applyExclusions(target, [rule]);

    expect(excluded.map((e) => e.shop.id)).toEqual(['f']);
  });

  test('フィールドの値がない店でも落ちない', () => {
    const rule = keywordGroup('g1', ['パスタ']);
    const bare = shop('g', { name: '店g', genre: {} });

    const { kept } = applyExclusions([bare], [rule]);

    expect(ids(kept)).toEqual(['g']);
  });

  test('単語がない、または空の単語だけのグループでは何も外さない', () => {
    const { kept } = applyExclusions(shops, [keywordGroup('g1', []), keywordGroup('g2', ['', ' '])]);

    expect(ids(kept)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  test('フィールドを1つも選んでいないグループでは何も外さない', () => {
    const { kept } = applyExclusions(shops, [keywordGroup('g1', ['もつ鍋'], [])]);

    expect(ids(kept)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});

describe('applyExclusions: 無効なルール', () => {
  const shops = [shop('J001', { name: '居酒屋 一番', catch: 'もつ鍋' })];

  test.each<[string, ExclusionRule]>([
    ['name_contains', nameContains('r1', '居酒屋', false)],
    ['shop_id', shopId('r1', 'J001', false)],
    ['keyword_group', keywordGroup('r1', ['もつ鍋'], undefined, false)],
  ])('無効な %s は使わない', (_type, rule) => {
    const { kept, excluded } = applyExclusions(shops, [rule]);

    expect(ids(kept)).toEqual(['J001']);
    expect(excluded).toEqual([]);
  });

  test('有効なルールと無効なルールが混ざっていても、有効なものだけを返す', () => {
    const rules = [nameContains('off', '居酒屋', false), shopId('on', 'J001')];

    const { excluded } = applyExclusions(shops, rules);

    expect(excluded).toEqual([{ shop: shops[0], ruleIds: ['on'] }]);
  });
});

describe('applyExclusions: 複数のルール', () => {
  test('1つの店が複数のルールに当たったとき、当たったルールの id をルールの順にすべて返す', () => {
    const target = shop('J001', { name: '居酒屋 一番', catch: 'もつ鍋が名物' });
    const rules = [
      keywordGroup('g1', ['もつ鍋']),
      nameContains('n1', 'ビストロ'),
      shopId('s1', 'J001'),
      nameContains('n2', '居酒屋'),
    ];

    const { kept, excluded } = applyExclusions([target], rules);

    expect(kept).toEqual([]);
    expect(excluded).toEqual([{ shop: target, ruleIds: ['g1', 's1', 'n2'] }]);
  });

  test('ルールがなければ何も外さない', () => {
    const shops = [shop('a'), shop('b')];

    const { kept, excluded } = applyExclusions(shops, []);

    expect(ids(kept)).toEqual(['a', 'b']);
    expect(excluded).toEqual([]);
  });

  test('kept と excluded は受け取った店の順を保つ', () => {
    const shops = [shop('a', { name: '居酒屋A' }), shop('b'), shop('c', { name: '居酒屋C' }), shop('d')];

    const { kept, excluded } = applyExclusions(shops, [nameContains('r1', '居酒屋')]);

    expect(ids(kept)).toEqual(['b', 'd']);
    expect(excluded.map((e) => e.shop.id)).toEqual(['a', 'c']);
  });

  test('受け取った店とルールを書き換えない', () => {
    const shops = [shop('a', { name: 'イザカヤ A' })];
    const rules = [nameContains('r1', '居酒屋'), keywordGroup('g1', ['ｲｻﾞｶﾔ'])];
    const snapshot = JSON.parse(JSON.stringify({ shops, rules }));

    applyExclusions(shops, rules);

    expect({ shops, rules }).toEqual(snapshot);
  });
});
