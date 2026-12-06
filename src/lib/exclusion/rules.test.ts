import { createKeywordRule, createShopIdRule } from './rules';

describe('createKeywordRule', () => {
  test('入力した文字列で、有効なキーワードのルールを作る', () => {
    expect(createKeywordRule('r1', '居酒屋')).toEqual({
      id: 'r1',
      type: 'keyword',
      value: '居酒屋',
      enabled: true,
    });
  });

  test('前後の空白は除いて保存する', () => {
    expect(createKeywordRule('r1', ' 居酒屋　').value).toBe('居酒屋');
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
