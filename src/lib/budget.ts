// 予算の上限による絞り込み。純粋関数だけを置く。
import type { Shop } from './shop';

/** 予算の上限として選べる金額(円) */
export const BUDGET_LIMIT_OPTIONS = [
  500, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000, 15000, 20000, 30000,
] as const;

/**
 * 予算コード(ホットペッパーの予算マスタ)と価格帯の対応。max が null は上限なし
 */
export const BUDGET_RANGES: Readonly<Record<string, { min: number; max: number | null }>> = {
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

function rangeOf(shop: Shop): { min: number; max: number | null } | undefined {
  const code = shop.budget?.code;
  if (!code || !Object.prototype.hasOwnProperty.call(BUDGET_RANGES, code)) return undefined;
  return BUDGET_RANGES[code];
}

/**
 * 予算の上限で絞る。
 * - 価格帯の上端が上限以下の店を残し、上限を超える店を外す
 * - budget.code がない店、価格帯がわからない店は残す
 * - limitYen を指定しなければ絞らない
 */
export function filterByBudget(
  shops: Shop[],
  limitYen?: number | null,
): { kept: Shop[]; removed: Shop[] } {
  if (limitYen == null) return { kept: [...shops], removed: [] };

  const kept: Shop[] = [];
  const removed: Shop[] = [];
  for (const shop of shops) {
    const range = rangeOf(shop);
    // 予算不明の店は残す。上限なしの価格帯(max が null)はどの上限も超える
    const overLimit = range !== undefined && (range.max === null || range.max > limitYen);
    (overLimit ? removed : kept).push(shop);
  }
  return { kept, removed };
}

/** 予算がわからない店(budget.code がない、または価格帯がわからない)なら true */
export function isBudgetUnknown(shop: Shop): boolean {
  return rangeOf(shop) === undefined;
}
