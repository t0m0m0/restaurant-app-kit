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
  const shopsByRule = new Map<string, Shop[]>();
  for (const { shop, ruleIds } of excluded) {
    for (const id of ruleIds) {
      const list = shopsByRule.get(id);
      if (list) list.push(shop);
      else shopsByRule.set(id, [shop]);
    }
  }

  const byRule: RuleBreakdown[] = [];
  for (const rule of rules) {
    const shops = shopsByRule.get(rule.id);
    if (shops) byRule.push({ rule, count: shops.length, shops });
  }
  return { total: excluded.length, byRule };
}
