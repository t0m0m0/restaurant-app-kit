// 予算の上限による絞り込み。純粋関数だけを置く。
import type { Shop } from './shop';

/** 予算の上限として選べる金額(円) */
export const BUDGET_LIMIT_OPTIONS = [
  500, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000, 15000, 20000, 30000,
] as const;

/**
 * 予算コード(ホットペッパーの予算マスタ)と価格帯の対応。max が null は上限なし
 */
export const BUDGET_RANGES: Readonly<Record<string, { min: number; max: number | null }>> = {};

/**
 * 予算の上限で絞る。
 * - 価格帯の上端が上限以下の店を残し、上限を超える店を外す
 * - budget.code がない店、価格帯がわからない店は残す
 * - limitYen を指定しなければ絞らない
 */
export function filterByBudget(
  _shops: Shop[],
  _limitYen?: number | null,
): { kept: Shop[]; removed: Shop[] } {
  throw new Error('not implemented');
}

/** 予算がわからない店(budget.code がない、または価格帯がわからない)なら true */
export function isBudgetUnknown(_shop: Shop): boolean {
  throw new Error('not implemented');
}
