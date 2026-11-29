import type { Shop } from './types';

/**
 * 予算マスタ(検索用ディナー予算 budget/v1)のコードと価格帯(円)。max が null は上端なし。
 * 実APIの budget/v1 の値と照合すること(フェーズ1時点では未照合)。
 */
const BUDGET_BANDS: Readonly<Record<string, { min: number; max: number | null }>> = {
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
};

/** 検索画面で選べる予算の上限(円)。価格帯の上端にそろえてある */
export const BUDGET_LIMIT_OPTIONS: readonly number[] = [
  500, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000, 15000, 20000, 30000,
];

function bandOf(shop: Shop) {
  const code = shop.budget.code;
  return code !== null && Object.hasOwn(BUDGET_BANDS, code) ? BUDGET_BANDS[code] : null;
}

/**
 * 予算の上限(円)で店を絞る。上限が null なら絞らない。
 * 店の budget.code を予算マスタの価格帯に対応させ、価格帯の上端が上限を超える店を外す。
 * budget.code がない、または予算マスタにないコードの店は残す(予算不明)。
 * kept と removed は元の並び順を保つ。
 */
export function filterByBudget(
  shops: Shop[],
  maxBudget: number | null,
): { kept: Shop[]; removed: Shop[] } {
  if (maxBudget === null) return { kept: [...shops], removed: [] };
  const kept: Shop[] = [];
  const removed: Shop[] = [];
  for (const shop of shops) {
    const band = bandOf(shop);
    const exceeds = band !== null && (band.max === null || band.max > maxBudget);
    (exceeds ? removed : kept).push(shop);
  }
  return { kept, removed };
}

/** 予算マスタの価格帯に対応させられない店なら true */
export function isBudgetUnknown(shop: Shop): boolean {
  return bandOf(shop) === null;
}

/** 一覧や詳細に出す予算の表記。予算不明なら「予算不明」、それ以外はAPIの budget.name をそのまま返す */
export function budgetLabel(shop: Shop): string {
  return isBudgetUnknown(shop) ? '予算不明' : shop.budget.name;
}
