// 除外した店のルールの行。除外ルールの画面(先頭の数件)と、除外した店の一覧の画面(全件)で使う
import { DeleteRow } from '@/components/grouped-list';
import { confirmRemoveRule } from '@/features/exclusion/confirm-remove';
import { ruleTitle } from '@/features/exclusion/format';
import { KEYWORD_PREVIEW_COUNT } from '@/features/exclusion/keyword-rows';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import type { ExclusionRule } from '@/lib/exclusion';

/** 除外ルールの画面に出す、除外した店の数。キーワードと同じ数にそろえる */
export const SHOP_PREVIEW_COUNT = KEYWORD_PREVIEW_COUNT;

type ShopRule = Extract<ExclusionRule, { type: 'shop_id' }>;

/** 除外した店のルールを新しい順に返す。ルールは追加した順に並んでいる */
export function useShopRules(): ShopRule[] {
  const { rules } = useExclusionRules();
  return rules.filter((r): r is ShopRule => r.type === 'shop_id').reverse();
}

export function ShopRuleRow({ rule }: { rule: ShopRule }) {
  const { removeRule } = useExclusionRules();
  const name = ruleTitle(rule);
  return (
    <DeleteRow
      label={name}
      onDelete={() => confirmRemoveRule(rule, removeRule)}
      deleteLabel={`${name}を除外した店から削除`}
    />
  );
}
