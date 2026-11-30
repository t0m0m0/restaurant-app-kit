// 検索結果の絞り込みの順番を決める。先に予算の上限で絞り、残った店に除外ルールを当てる。
// 予算で外した店は検索条件による絞り込みなので、除外(excluded)には入れない
import { filterByBudget } from './budget';
import { applyExclusions } from './exclusion/apply';
import type { ExcludedShop, ExclusionContext, ExclusionRule } from './exclusion/types';
import type { Shop } from './shop';

export type FilterOptions = {
  /** 予算の上限(円)。null か undefined なら絞らない */
  budgetLimit?: number | null;
  rules: ExclusionRule[];
  ctx?: ExclusionContext;
};

export type FilteredShops = {
  /** 表示する店 */
  kept: Shop[];
  /** 予算の上限で外した店 */
  budgetRemoved: Shop[];
  /** 除外ルールで外した店 */
  excluded: ExcludedShop[];
};

export function filterShops(shops: Shop[], options: FilterOptions): FilteredShops {
  const budget = filterByBudget(shops, options.budgetLimit);
  const { kept, excluded } = applyExclusions(budget.kept, options.rules, options.ctx);
  return { kept, budgetRemoved: budget.removed, excluded };
}
