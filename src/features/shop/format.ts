// 店舗の表示用の文字列。APIの値は書き換えず、並べるだけにする
import { isBudgetUnknown } from '@/lib/budget';
import type { Shop } from '@/lib/shop';

export const BUDGET_UNKNOWN = '予算不明';

/** 一覧と詳細に出す予算。予算コードがない店は「予算不明」 */
export function budgetLabel(shop: Shop): string {
  if (isBudgetUnknown(shop)) return BUDGET_UNKNOWN;
  return `予算 ${shop.budget?.name ?? ''}`.trim();
}

/** 一覧の2行目。ジャンルと最寄り駅 */
export function shopSubtitle(shop: Shop): string | undefined {
  const parts = [shop.genre.name, shop.stationName ? `${shop.stationName}駅` : undefined].filter(
    (p): p is string => !!p,
  );
  return parts.length > 0 ? parts.join(' · ') : undefined;
}
