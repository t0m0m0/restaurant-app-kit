import { createKeywordGroupRule, createNameContainsRule, createShopIdRule } from './rules';
import { KEYWORD_FIELDS } from './types';

describe('createNameContainsRule', () => {
  test('入力した文字列で、有効なルールを作る', () => {
    expect(createNameContainsRule('r1', '居酒屋')).toEqual({
      id: 'r1',
      type: 'name_contains',
      value: '居酒屋',
      enabled: true,
    });
  });

  test('前後の空白は除いて保存する', () => {
    expect(createNameContainsRule('r1', ' 居酒屋　').value).toBe('居酒屋');
  });
});

describe('createShopIdRule', () => {
  test('店舗IDと、追加したときの店名をラベルの初期値として持つ', () => {
    expect(createShopIdRule('r1', { id: 'J001', name: '居酒屋 一番' })).toEqual({
      id: 'r1',
      type: 'shop_id',
      value: 'J001',
      label: '居酒屋 一番',
      enabled: true,
    });
  });

  test('店舗IDと店名のほかの店舗データは持たない', () => {
    const shop = { id: 'J001', name: '居酒屋 一番', catch: 'もつ鍋', address: '東京都', genre: {} };

    const rule = createShopIdRule('r1', shop);

    expect(Object.keys(rule).sort()).toEqual(['enabled', 'id', 'label', 'type', 'value']);
  });
});

describe('createKeywordGroupRule', () => {
  test('判定するフィールドの初期値は4つ全部', () => {
    const rule = createKeywordGroupRule('g1', '鍋もの');

    expect(rule.fields).toEqual(['name', 'catch', 'genre.catch', 'genre.name']);
    expect(rule.fields).toEqual([...KEYWORD_FIELDS]);
  });

  test('名前と単語を持ち、有効な状態で作る', () => {
    expect(createKeywordGroupRule('g1', '鍋もの', ['もつ鍋', 'しゃぶしゃぶ'])).toEqual({
      id: 'g1',
      type: 'keyword_group',
      name: '鍋もの',
      words: ['もつ鍋', 'しゃぶしゃぶ'],
      fields: ['name', 'catch', 'genre.catch', 'genre.name'],
      enabled: true,
    });
  });

  test('単語を渡さなければ空の束で作る', () => {
    expect(createKeywordGroupRule('g1', '鍋もの').words).toEqual([]);
  });

  test('作ったグループのフィールドを変えても、ほかのグループの初期値に影響しない', () => {
    const first = createKeywordGroupRule('g1', 'A');
    first.fields.pop();

    expect(createKeywordGroupRule('g2', 'B').fields).toHaveLength(4);
    expect(KEYWORD_FIELDS).toHaveLength(4);
  });
});
