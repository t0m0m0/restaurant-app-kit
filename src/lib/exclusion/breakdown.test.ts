import type { Shop } from '../shop';

import { applyExclusions } from './apply';
import { summarizeExclusions } from './breakdown';
import type { ExclusionRule } from './types';

function shop(id: string, name: string, catchText?: string): Shop {
  return { id, name, catch: catchText, genre: {} };
}

const izakaya: ExclusionRule = { id: 'n1', type: 'name_contains', value: '居酒屋', enabled: true };
const motsu: ExclusionRule = {
  id: 'g1',
  type: 'keyword_group',
  name: '鍋',
  words: ['もつ鍋'],
  fields: ['name', 'catch'],
  enabled: true,
};
const hidden: ExclusionRule = { id: 's1', type: 'shop_id', value: 'J005', label: '行かない店', enabled: true };
const unused: ExclusionRule = { id: 'n2', type: 'name_contains', value: 'ステーキ', enabled: true };
const disabled: ExclusionRule = { id: 'n3', type: 'name_contains', value: 'ビストロ', enabled: false };

const shops = [
  shop('J001', '居酒屋 一番'),
  shop('J002', 'ビストロ 青山'),
  shop('J003', '居酒屋 もつ鍋 二郎'),
  shop('J004', '和食 さくら', 'もつ鍋が名物'),
  shop('J005', 'カフェ うみ'),
  shop('J006', '大衆居酒屋 みなと'),
];

const rules = [izakaya, motsu, hidden, unused, disabled];

describe('summarizeExclusions', () => {
  const { excluded } = applyExclusions(shops, rules);
  const breakdown = summarizeExclusions(excluded, rules);

  test('除外の総数は、除外された店の数(複数のルールに当たった店も1回)', () => {
    // J001, J003, J004, J005, J006。J003 は2つのルールに当たる
    expect(breakdown.total).toBe(5);
  });

  test('ルールごとの件数と、そのルールで外れた店が正しい', () => {
    const summary = breakdown.byRule.map((b) => ({
      ruleId: b.rule.id,
      count: b.count,
      shopIds: b.shops.map((s) => s.id),
    }));

    expect(summary).toEqual([
      { ruleId: 'n1', count: 3, shopIds: ['J001', 'J003', 'J006'] },
      { ruleId: 'g1', count: 2, shopIds: ['J003', 'J004'] },
      { ruleId: 's1', count: 1, shopIds: ['J005'] },
    ]);
  });

  test('ルールごとの件数は、そのルールの店の一覧の長さと一致する', () => {
    for (const b of breakdown.byRule) {
      expect(b.count).toBe(b.shops.length);
    }
  });

  test('1件も外していないルールと無効なルールは内訳に出さない', () => {
    const ruleIds = breakdown.byRule.map((b) => b.rule.id);

    expect(ruleIds).not.toContain('n2');
    expect(ruleIds).not.toContain('n3');
  });

  test('内訳のルールは受け取ったルールそのもの(内訳画面からオフにするときに使う)', () => {
    expect(breakdown.byRule[0].rule).toBe(izakaya);
  });

  test('ルールの順は rules の順に従う', () => {
    const reversed = [...rules].reverse();

    const result = summarizeExclusions(applyExclusions(shops, reversed).excluded, reversed);

    expect(result.byRule.map((b) => b.rule.id)).toEqual(['s1', 'g1', 'n1']);
  });

  test('何も除外していなければ、総数は0で内訳は空', () => {
    expect(summarizeExclusions([], rules)).toEqual({ total: 0, byRule: [] });
  });
});
