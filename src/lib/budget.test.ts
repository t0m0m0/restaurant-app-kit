import { BUDGET_LIMIT_OPTIONS, BUDGET_RANGES, filterByBudget, isBudgetUnknown } from './budget';
import type { Shop } from './shop';

function shop(id: string, budgetCode?: string): Shop {
  return {
    id,
    name: `店${id}`,
    genre: {},
    budget: budgetCode === undefined ? undefined : { code: budgetCode },
  };
}

const ids = (shops: Shop[]) => shops.map((s) => s.id);

describe('BUDGET_RANGES', () => {
  test('予算マスタのコードと価格帯が対応している', () => {
    expect(BUDGET_RANGES).toEqual({
      B009: { min: 0, max: 500 },
      B010: { min: 501, max: 1000 },
      B011: { min: 1001, max: 1500 },
      B001: { min: 1501, max: 2000 },
      B002: { min: 2001, max: 3000 },
      B003: { min: 3001, max: 4000 },
      B008: { min: 4001, max: 5000 },
      B004: { min: 5001, max: 7000 },
      B005: { min: 7001, max: 10000 },
      B006: { min: 10001, max: 15000 },
      B012: { min: 15001, max: 20000 },
      B013: { min: 20001, max: 30000 },
      B014: { min: 30001, max: null },
    });
  });

  test('上限の選択肢は価格帯の上端と一致する', () => {
    const upperBounds = Object.values(BUDGET_RANGES)
      .map((r) => r.max)
      .filter((m): m is number => m !== null)
      .sort((a, b) => a - b);
    expect([...BUDGET_LIMIT_OPTIONS]).toEqual(upperBounds);
  });
});

describe('filterByBudget', () => {
  const shops = [
    shop('a', 'B010'), // 501～1000円
    shop('b', 'B001'), // 1501～2000円
    shop('c', 'B002'), // 2001～3000円
    shop('d', 'B003'), // 3001～4000円
    shop('e', 'B014'), // 30001円～
    shop('f'), // 予算コードなし
  ];

  test('価格帯が上限以下の店を残し、上限を超える店を外す', () => {
    const { kept, removed } = filterByBudget(shops, 3000);

    expect(ids(kept)).toEqual(['a', 'b', 'c', 'f']);
    expect(ids(removed)).toEqual(['d', 'e']);
  });

  test('価格帯の上端がちょうど上限と同じ店は残す', () => {
    const { kept } = filterByBudget([shop('c', 'B002')], 3000);

    expect(ids(kept)).toEqual(['c']);
  });

  test('価格帯の一部でも上限を超える店は外す', () => {
    const { kept, removed } = filterByBudget([shop('c', 'B002')], 2000);

    expect(ids(kept)).toEqual([]);
    expect(ids(removed)).toEqual(['c']);
  });

  test('上限のない価格帯(30001円～)は、どの上限でも外す', () => {
    const { removed } = filterByBudget([shop('e', 'B014')], 30000);

    expect(ids(removed)).toEqual(['e']);
  });

  test('budget.code がない店は残す', () => {
    const noBudget: Shop = { id: 'g', name: '店g', genre: {} };
    const emptyCode: Shop = { id: 'h', name: '店h', genre: {}, budget: { name: '' } };

    const { kept, removed } = filterByBudget([noBudget, emptyCode], 500);

    expect(ids(kept)).toEqual(['g', 'h']);
    expect(removed).toEqual([]);
  });

  test('予算マスタにないコードの店は残す', () => {
    const { kept } = filterByBudget([shop('x', 'B999')], 500);

    expect(ids(kept)).toEqual(['x']);
  });

  test.each([
    ['undefined', undefined],
    ['null', null],
  ])('上限を指定しない(%s)ときは絞らない', (_label, limit) => {
    const { kept, removed } = filterByBudget(shops, limit);

    expect(ids(kept)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(removed).toEqual([]);
  });

  test('店の並び順を保つ', () => {
    const reordered = [shop('d', 'B003'), shop('f'), shop('a', 'B010'), shop('c', 'B002')];

    const { kept } = filterByBudget(reordered, 3000);

    expect(ids(kept)).toEqual(['f', 'a', 'c']);
  });

  test('受け取った配列と店を書き換えない', () => {
    const input = [shop('a', 'B010'), shop('d', 'B003')];
    const snapshot = JSON.parse(JSON.stringify(input));

    filterByBudget(input, 1000);

    expect(input).toEqual(snapshot);
  });
});

describe('isBudgetUnknown', () => {
  test('budget.code がない店は予算不明', () => {
    expect(isBudgetUnknown(shop('f'))).toBe(true);
    expect(isBudgetUnknown({ id: 'h', name: '店h', genre: {}, budget: { code: '' } })).toBe(true);
  });

  test('予算マスタにないコードの店は予算不明', () => {
    expect(isBudgetUnknown(shop('x', 'B999'))).toBe(true);
  });

  test('予算マスタにあるコードの店は予算不明ではない', () => {
    expect(isBudgetUnknown(shop('a', 'B010'))).toBe(false);
    expect(isBudgetUnknown(shop('e', 'B014'))).toBe(false);
  });

  test('上限で絞ったあとも、残った予算不明の店を見分けられる', () => {
    const { kept } = filterByBudget([shop('a', 'B010'), shop('f')], 1000);

    expect(kept.filter(isBudgetUnknown).map((s) => s.id)).toEqual(['f']);
  });
});
