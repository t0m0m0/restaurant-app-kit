import {
  addRuleOnce,
  checkKeywordInput,
  createKeywordRule,
  createShopIdRule,
  setChainEnabled,
} from './rules';
import type { ExclusionRule } from './types';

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

const keyword = (id: string, value: string): ExclusionRule => ({
  id,
  type: 'keyword',
  value,
  enabled: true,
});
const shop = (id: string, value: string): ExclusionRule => ({
  id,
  type: 'shop_id',
  value,
  label: '店',
  enabled: true,
});
const chain = (id: string, enabled: boolean): ExclusionRule => ({ id, type: 'chain', enabled });

describe('checkKeywordInput', () => {
  const existing = [keyword('k1', '焼肉'), keyword('k2', 'カフェ'), shop('s1', 'J001'), chain('c1', true)];

  test('前後の空白を除いた値で、追加できると返す', () => {
    expect(checkKeywordInput('　もつ鍋 ', existing)).toEqual({ ok: true, value: 'もつ鍋' });
  });

  test('空、半角の空白だけ、全角の空白だけの入力は「空」として追加しない', () => {
    for (const input of ['', '   ', '　　', ' 　 ']) {
      expect(checkKeywordInput(input, existing)).toEqual({ ok: false, reason: 'empty', value: '' });
    }
  });

  test('同じキーワードがすでにあれば「重複」として追加しない', () => {
    expect(checkKeywordInput(' 焼肉 ', existing)).toEqual({
      ok: false,
      reason: 'duplicate',
      value: '焼肉',
    });
  });

  test('正規化して同じもの(全角と半角、ひらがなとカタカナ)も重複とする', () => {
    expect(checkKeywordInput('かふぇ', existing)).toMatchObject({ ok: false, reason: 'duplicate' });
    expect(checkKeywordInput('ｶﾌｪ', existing)).toMatchObject({ ok: false, reason: 'duplicate' });
    expect(checkKeywordInput('ＢＡＲ', [keyword('k3', 'BAR')])).toMatchObject({
      ok: false,
      reason: 'duplicate',
    });
  });

  test('店やチェーン店のルールとは比べない', () => {
    expect(checkKeywordInput('J001', existing)).toEqual({ ok: true, value: 'J001' });
  });

  test('ルールがなければ、空でない入力は追加できる', () => {
    expect(checkKeywordInput('焼肉', [])).toEqual({ ok: true, value: '焼肉' });
  });
});

describe('addRuleOnce', () => {
  const rules = [keyword('k1', '焼肉'), shop('s1', 'J001'), chain('c1', false)];

  test('違うルールは末尾に足す', () => {
    const next = addRuleOnce(rules, keyword('k2', 'もつ鍋'));

    expect(next.map((r) => r.id)).toEqual(['k1', 's1', 'c1', 'k2']);
    expect(rules).toHaveLength(3);
  });

  test('正規化して同じキーワードは足さず、元の一覧をそのまま返す', () => {
    expect(addRuleOnce(rules, keyword('k2', '焼肉'))).toBe(rules);
    expect(addRuleOnce(rules, keyword('k2', ' 焼肉　'))).toBe(rules);
    expect(addRuleOnce([keyword('k1', 'モツ鍋')], keyword('k2', 'もつ鍋'))).toHaveLength(1);
  });

  test('同じ店舗IDの店は足さない', () => {
    expect(addRuleOnce(rules, shop('s2', 'J001'))).toBe(rules);
    expect(addRuleOnce(rules, shop('s2', 'J002')).map((r) => r.id)).toEqual(['k1', 's1', 'c1', 's2']);
  });

  test('チェーン店のルールは1つだけ。2つ目は足さない', () => {
    expect(addRuleOnce(rules, chain('c2', true))).toBe(rules);
    expect(addRuleOnce([keyword('k1', '焼肉')], chain('c2', true)).map((r) => r.id)).toEqual(['k1', 'c2']);
  });

  test('キーワードと店舗IDの値が同じでも、種類が違えば足す', () => {
    expect(addRuleOnce(rules, keyword('k2', 'J001')).map((r) => r.id)).toEqual(['k1', 's1', 'c1', 'k2']);
  });
});

describe('setChainEnabled', () => {
  test('チェーン店のルールがないときにオンにすると、有効なルールを1つ末尾に作る', () => {
    const rules = [keyword('k1', '焼肉')];

    expect(setChainEnabled(rules, true, 'new')).toEqual([
      keyword('k1', '焼肉'),
      { id: 'new', type: 'chain', enabled: true },
    ]);
  });

  test('ないときにオフにしても何も変えない(元の一覧を返す)', () => {
    const rules = [keyword('k1', '焼肉')];

    expect(setChainEnabled(rules, false, 'new')).toBe(rules);
  });

  test('あるときは、id と位置を変えずに enabled だけを変える', () => {
    const rules = [keyword('k1', '焼肉'), chain('c1', false), shop('s1', 'J001')];

    expect(setChainEnabled(rules, true, 'new')).toEqual([
      keyword('k1', '焼肉'),
      chain('c1', true),
      shop('s1', 'J001'),
    ]);
    expect(setChainEnabled([chain('c1', true)], false, 'new')).toEqual([chain('c1', false)]);
  });

  test('すでにその状態なら元の一覧を返す', () => {
    const rules = [chain('c1', true)];

    expect(setChainEnabled(rules, true, 'new')).toBe(rules);
  });

  test('オンとオフを繰り返しても、チェーン店のルールは1つ', () => {
    let rules: ExclusionRule[] = [keyword('k1', '焼肉')];
    const steps = [true, false, true, true, false, false, true];
    steps.forEach((enabled, i) => {
      rules = setChainEnabled(rules, enabled, `new${i}`);
    });

    expect(rules.filter((r) => r.type === 'chain')).toEqual([chain('new0', true)]);
    expect(rules[0]).toEqual(keyword('k1', '焼肉'));
  });

  test('ほかのルールは変えない', () => {
    const rules = [keyword('k1', '焼肉'), shop('s1', 'J001')];

    const next = setChainEnabled(rules, true, 'c1');

    expect(next.slice(0, 2)).toEqual(rules);
    expect(next[0]).toBe(rules[0]);
    expect(next[1]).toBe(rules[1]);
  });
});
