import { budgetLabel, filterByBudget, isBudgetUnknown } from './budget';
import type { Shop } from './types';

// 予算マスタ(検索用ディナー予算)のコードと価格帯
// B009: ～500円 / B010: 501～1000円 / B011: 1001～1500円 / B001: 1501～2000円 / B002: 2001～3000円
// B003: 3001～4000円 / B008: 4001～5000円 / B004: 5001～7000円 / B005: 7001～10000円
// B006: 10001～15000円 / B012: 15001～20000円 / B013: 20001～30000円 / B014: 30001円～

function makeShop(id: string, budgetCode: string | null, budgetName = ''): Shop {
  return {
    id,
    name: `店${id}`,
    nameKana: '',
    address: '',
    stationName: '',
    lat: null,
    lng: null,
    genre: { code: '', name: '', catch: '' },
    subGenre: null,
    budget: { code: budgetCode, name: budgetName, average: '' },
    budgetMemo: '',
    catch: '',
    access: '',
    open: '',
    close: '',
    capacity: null,
    url: `https://www.hotpepper.jp/str${id}/`,
    photo: { l: null, m: null, s: null },
    logoImage: null,
    largeArea: null,
    middleArea: null,
    smallArea: null,
  };
}

const ids = (shops: Shop[]) => shops.map((s) => s.id);

describe('filterByBudget', () => {
  const shops = [
    makeShop('a', 'B009'), // ～500円
    makeShop('b', 'B001'), // 1501～2000円
    makeShop('c', 'B002'), // 2001～3000円
    makeShop('d', 'B003'), // 3001～4000円
    makeShop('e', null), // 予算不明
    makeShop('f', 'B014'), // 30001円～
    makeShop('g', 'B010'), // 501～1000円
  ];

  test('上限を指定しなければ絞らない', () => {
    const { kept, removed } = filterByBudget(shops, null);
    expect(ids(kept)).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    expect(removed).toEqual([]);
  });

  test('上限以下の店を残し、上限を超える店を外す。並び順は保つ', () => {
    const { kept, removed } = filterByBudget(shops, 3000);
    expect(ids(kept)).toEqual(['a', 'b', 'c', 'e', 'g']);
    expect(ids(removed)).toEqual(['d', 'f']);
  });

  test('価格帯の上端が上限とちょうど同じ店は残す', () => {
    const { kept } = filterByBudget([makeShop('x', 'B010'), makeShop('y', 'B011')], 1000);
    expect(ids(kept)).toEqual(['x']);
  });

  test('価格帯の上端が上限を超える店は、下端が上限以下でも外す', () => {
    // B002 は 2001～3000円。上限 2500円では上端の 3000円が上限を超える
    const { kept, removed } = filterByBudget([makeShop('x', 'B001'), makeShop('y', 'B002')], 2500);
    expect(ids(kept)).toEqual(['x']);
    expect(ids(removed)).toEqual(['y']);
  });

  test('上端のない価格帯(30001円～)は、どの上限でも外す', () => {
    const { removed } = filterByBudget([makeShop('x', 'B014')], 1_000_000);
    expect(ids(removed)).toEqual(['x']);
  });

  test('budget.code がない店は上限があっても残す', () => {
    const { kept } = filterByBudget([makeShop('x', null)], 500);
    expect(ids(kept)).toEqual(['x']);
  });

  test('予算マスタにないコードの店は残す', () => {
    const { kept } = filterByBudget([makeShop('x', 'B999')], 500);
    expect(ids(kept)).toEqual(['x']);
  });

  test('上限で外した店は removed に入り、kept と removed で元の店がすべてそろう', () => {
    const { kept, removed } = filterByBudget(shops, 2000);
    expect([...ids(kept), ...ids(removed)].sort()).toEqual(ids(shops).sort());
    expect(ids(removed)).toEqual(['c', 'd', 'f']);
  });

  test('元の配列を変更しない', () => {
    const input = [makeShop('x', 'B003'), makeShop('y', 'B009')];
    filterByBudget(input, 1000);
    expect(ids(input)).toEqual(['x', 'y']);
  });
});

describe('isBudgetUnknown', () => {
  test('budget.code がない店は予算不明', () => {
    expect(isBudgetUnknown(makeShop('x', null))).toBe(true);
  });

  test('予算マスタにないコードの店は予算不明', () => {
    expect(isBudgetUnknown(makeShop('x', 'B999'))).toBe(true);
  });

  test('予算マスタにあるコードの店は予算不明ではない', () => {
    expect(isBudgetUnknown(makeShop('x', 'B002'))).toBe(false);
  });
});

describe('budgetLabel', () => {
  test('予算不明の店は「予算不明」', () => {
    expect(budgetLabel(makeShop('x', null))).toBe('予算不明');
    expect(budgetLabel(makeShop('y', 'B999', '謎の予算'))).toBe('予算不明');
  });

  test('予算がわかる店はAPIの budget.name をそのまま返す', () => {
    expect(budgetLabel(makeShop('x', 'B002', '2001～3000円'))).toBe('2001～3000円');
  });
});
