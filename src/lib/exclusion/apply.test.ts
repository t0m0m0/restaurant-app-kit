import type { Shop } from '../shop';

import { applyExclusions } from './apply';
import type { ExclusionRule } from './types';

function shop(id: string, fields: Partial<Omit<Shop, 'id'>> = {}): Shop {
  return { id, name: `店${id}`, genre: {}, ...fields };
}

function keyword(id: string, value: string, enabled = true): ExclusionRule {
  return { id, type: 'keyword', value, enabled };
}

function shopId(id: string, value: string, enabled = true): ExclusionRule {
  return { id, type: 'shop_id', value, label: `ラベル${value}`, enabled };
}

const ids = (shops: Shop[]) => shops.map((s) => s.id);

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

describe('applyExclusions: keyword', () => {
  const byName = shop('a', { name: 'もつ鍋 ひろし' });
  const byCatch = shop('b', { name: '和食 さくら', catch: '名物のもつ鍋をどうぞ' });
  const byGenreCatch = shop('c', { name: '炉端 たけ', genre: { catch: '自慢のもつ鍋と煮込み' } });
  const byGenreName = shop('d', { name: 'もつ料理 うみ', genre: { name: 'もつ鍋・居酒屋' } });
  const none = shop('e', {
    name: 'イタリアン ルナ',
    catch: 'パスタが自慢',
    genre: { name: 'イタリアン', catch: '手打ちパスタ' },
  });
  const shops = [byName, byCatch, byGenreCatch, byGenreName, none];

  test('店名、お店キャッチ、ジャンルのキャッチ、ジャンル名のどれかにキーワードを含む店を外す', () => {
    const { kept, excluded } = applyExclusions(shops, [keyword('k1', 'もつ鍋')]);

    expect(ids(kept)).toEqual(['e']);
    expect(excluded.map((e) => e.shop.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(excluded.every((e) => e.ruleIds.join() === 'k1')).toBe(true);
  });

  test('正規化してから比べる(カタカナのキーワードがひらがなの店名に当たる)', () => {
    const target = [shop('f', { name: 'いざかや はなこ' }), shop('g', { name: 'ビストロ 青山' })];

    const { excluded } = applyExclusions(target, [keyword('k1', 'イザカヤ')]);

    expect(excluded.map((e) => e.shop.id)).toEqual(['f']);
  });

  test('正規化してから比べる(全角と半角、空白の違いを無視する)', () => {
    const target = [shop('h', { name: '和食 さくら', catch: 'ＢＡＲ ＫＩＴＥ 併設' })];

    const { excluded } = applyExclusions(target, [keyword('k1', 'BARKITE')]);

    expect(excluded.map((e) => e.shop.id)).toEqual(['h']);
  });

  test('ほかのフィールド(住所など)は見ない', () => {
    const target = [shop('i', { name: 'カフェ うみ', address: '東京都 もつ鍋横丁', genre: {} })];

    const { kept } = applyExclusions(target, [keyword('k1', 'もつ鍋')]);

    expect(ids(kept)).toEqual(['i']);
  });

  test('フィールドの値がない店でも落ちない', () => {
    const bare = shop('j', { name: '店j', genre: {} });

    const { kept } = applyExclusions([bare], [keyword('k1', 'パスタ')]);

    expect(ids(kept)).toEqual(['j']);
  });

  test('空や空白だけのキーワードでは何も外さない', () => {
    const { kept } = applyExclusions(shops, [keyword('k1', ''), keyword('k2', ' 　')]);

    expect(ids(kept)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});

describe('applyExclusions: 無効なルール', () => {
  const shops = [shop('J001', { name: '居酒屋 一番', catch: 'もつ鍋' })];

  test.each<[string, ExclusionRule]>([
    ['keyword', keyword('r1', 'もつ鍋', false)],
    ['shop_id', shopId('r1', 'J001', false)],
  ])('無効な %s は使わない', (_type, rule) => {
    const { kept, excluded } = applyExclusions(shops, [rule]);

    expect(ids(kept)).toEqual(['J001']);
    expect(excluded).toEqual([]);
  });

  test('有効なルールと無効なルールが混ざっていても、有効なものだけを返す', () => {
    const rules = [keyword('off', '居酒屋', false), shopId('on', 'J001')];

    const { excluded } = applyExclusions(shops, rules);

    expect(excluded).toEqual([{ shop: shops[0], ruleIds: ['on'] }]);
  });
});

describe('applyExclusions: 複数のルール', () => {
  test('1つの店が複数のルールに当たったとき、当たったルールの id をルールの順にすべて返す', () => {
    const target = shop('J001', { name: '居酒屋 一番', catch: 'もつ鍋が名物' });
    const rules = [
      keyword('k1', 'もつ鍋'),
      keyword('k2', 'ビストロ'),
      shopId('s1', 'J001'),
      keyword('k3', '居酒屋'),
    ];

    const { kept, excluded } = applyExclusions([target], rules);

    expect(kept).toEqual([]);
    expect(excluded).toEqual([{ shop: target, ruleIds: ['k1', 's1', 'k3'] }]);
  });

  test('ルールがなければ何も外さない', () => {
    const shops = [shop('a'), shop('b')];

    const { kept, excluded } = applyExclusions(shops, []);

    expect(ids(kept)).toEqual(['a', 'b']);
    expect(excluded).toEqual([]);
  });

  test('kept と excluded は受け取った店の順を保つ', () => {
    const shops = [shop('a', { name: '居酒屋A' }), shop('b'), shop('c', { name: '居酒屋C' }), shop('d')];

    const { kept, excluded } = applyExclusions(shops, [keyword('r1', '居酒屋')]);

    expect(ids(kept)).toEqual(['b', 'd']);
    expect(excluded.map((e) => e.shop.id)).toEqual(['a', 'c']);
  });

  test('受け取った店とルールを書き換えない', () => {
    const shops = [shop('a', { name: 'イザカヤ A' })];
    const rules = [keyword('r1', '居酒屋'), keyword('r2', 'ｲｻﾞｶﾔ')];
    const snapshot = JSON.parse(JSON.stringify({ shops, rules }));

    applyExclusions(shops, rules);

    expect({ shops, rules }).toEqual(snapshot);
  });
});
