// 検索条件の表示用の文字列
import type { RangeMeters } from '@/lib/api-types';

export function formatRange(meters: RangeMeters): string {
  return meters >= 1000 ? `${meters / 1000}km` : `${meters}m`;
}

export function formatYen(yen: number): string {
  return `${yen.toLocaleString('ja-JP')}円`;
}

export function formatBudgetLimit(limit: number | null): string {
  return limit === null ? '指定なし' : `〜${formatYen(limit)}`;
}
