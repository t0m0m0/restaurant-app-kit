import type { Shop } from './types';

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
  throw new Error('not implemented');
}

/** 予算マスタの価格帯に対応させられない店なら true */
export function isBudgetUnknown(shop: Shop): boolean {
  throw new Error('not implemented');
}

/** 一覧や詳細に出す予算の表記。予算不明なら「予算不明」、それ以外はAPIの budget.name をそのまま返す */
export function budgetLabel(shop: Shop): string {
  throw new Error('not implemented');
}
