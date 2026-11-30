// 除外内訳(ルールごとの件数と、そのルールで外れた店)
import type { Shop } from '../shop';

import type { ExcludedShop, ExclusionRule } from './types';

export type RuleBreakdown = {
  rule: ExclusionRule;
  /** このルールに当たった店の数。ほかのルールにも当たった店も数える */
  count: number;
  /** このルールに当たった店。除外された順 */
  shops: Shop[];
};

export type ExclusionBreakdown = {
  /** 除外された店の数(1つの店は1回だけ数える) */
  total: number;
  /** 1件以上外したルールだけを、rules の順に並べる */
  byRule: RuleBreakdown[];
};

export function summarizeExclusions(
  excluded: ExcludedShop[],
  rules: ExclusionRule[],
): ExclusionBreakdown {
  throw new Error('not implemented');
}
