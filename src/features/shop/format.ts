// 店舗の表示用の文字列。APIの値は書き換えず、並べるだけにする
import { isBudgetUnknown } from '@/lib/budget';
import { formatDistance } from '@/lib/distance';
import type { Shop } from '@/lib/shop';

/** 予算コードがない店に出す文言 */
export const BUDGET_UNKNOWN = '予算不明';

/** 一覧の2行目。ジャンルと最寄り駅 */
export function shopSubtitle(shop: Shop): string | undefined {
  const parts = [shop.genre.name, shop.stationName ? `${shop.stationName}駅` : undefined].filter(
    (p): p is string => !!p,
  );
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

/** 一覧の行に太字で出す、予算と距離。「2001～3000円 · 120m」。距離は現在地で探したときだけ */
export function shopFacts(shop: Shop, meters?: number): string {
  const budget = isBudgetUnknown(shop) ? BUDGET_UNKNOWN : shop.budget?.name;
  // 「現在地から」は画面の上の題名にあるので、行では省く
  const distance = meters === undefined ? undefined : formatDistance(meters).text.replace('現在地から ', '');
  return [budget, distance].filter((p): p is string => !!p).join(' · ');
}
