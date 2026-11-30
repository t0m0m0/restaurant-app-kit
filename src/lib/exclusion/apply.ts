// 除外ルールの適用
import type { Shop } from '../shop';

import type { ExclusionContext, ExclusionResult, ExclusionRule } from './types';

/**
 * 店ごとに、除外されたかどうかと、どのルールで除外されたかを返す。
 * - 無効なルール(enabled: false)は使わない
 * - 1つの店が複数のルールに当たったときは、当たったルールの id をルールの順にすべて返す
 * - kept と excluded は、受け取った店の順を保つ
 */
export function applyExclusions(
  shops: Shop[],
  rules: ExclusionRule[],
  ctx: ExclusionContext = {},
): ExclusionResult {
  throw new Error('not implemented');
}
