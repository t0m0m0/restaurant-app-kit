import { summarizeExclusions } from './exclusion/breakdown';
import type { ExclusionRule } from './exclusion/types';
import { filterShops } from './filter-shops';
import type { Shop } from './shop';

function shop(id: string, name: string, budgetCode?: string): Shop {
  return { id, name, genre: {}, budget: budgetCode ? { code: budgetCode } : undefined };
}

const ids = (shops: Shop[]) => shops.map((s) => s.id);

const izakaya: ExclusionRule = { id: 'n1', type: 'name_contains', value: '居酒屋', enabled: true };

const shops = [
  shop('a', '居酒屋 安い', 'B010'), // 501～1000円。除外ルールに当たる
  shop('b', '居酒屋 高い', 'B005'), // 7001～10000円。予算でも除外ルールでも外れる
  shop('c', 'ビストロ 高い', 'B005'), // 予算で外れる
  shop('d', 'ビストロ 安い', 'B002'), // 2001～3000円。残る
  shop('e', '居酒屋 予算不明'), // 予算不明は残すが、除外ルールに当たる
  shop('f', 'カフェ 予算不明'), // 残る
];

describe('filterShops', () => {
  test('予算の上限で絞ったあと、除外ルールを当てる', () => {
    const result = filterShops(shops, { budgetLimit: 3000, rules: [izakaya] });

    expect(ids(result.kept)).toEqual(['d', 'f']);
    expect(ids(result.budgetRemoved)).toEqual(['b', 'c']);
    expect(result.excluded.map((e) => e.shop.id)).toEqual(['a', 'e']);
  });

  test('予算で外した店は、除外ルールに当たっていても除外の件数に入らない', () => {
    const result = filterShops(shops, { budgetLimit: 3000, rules: [izakaya] });

    expect(result.excluded.map((e) => e.shop.id)).not.toContain('b');
    expect(summarizeExclusions(result.excluded, [izakaya]).total).toBe(2);
  });

  test('予算の上限を指定しなければ、除外ルールだけで絞る', () => {
    const result = filterShops(shops, { budgetLimit: null, rules: [izakaya] });

    expect(ids(result.kept)).toEqual(['c', 'd', 'f']);
    expect(result.budgetRemoved).toEqual([]);
    expect(result.excluded.map((e) => e.shop.id)).toEqual(['a', 'b', 'e']);
  });

  test('ルールがなければ、予算だけで絞る', () => {
    const result = filterShops(shops, { budgetLimit: 3000, rules: [] });

    expect(ids(result.kept)).toEqual(['a', 'd', 'e', 'f']);
    expect(result.excluded).toEqual([]);
  });
});
