// 個別に除外した店のルールの行。個別に除外した店の一覧の画面で使う
import { DeleteRow } from '@/components/grouped-list';
import { ruleTitle } from '@/features/exclusion/format';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import type { ExclusionRule } from '@/lib/exclusion';

type ShopRule = Extract<ExclusionRule, { type: 'shop_id' }>;

/** 除外した店のルールを新しい順に返す。ルールは追加した順に並んでいる */
export function useShopRules(): ShopRule[] {
  const { rules } = useExclusionRules();
  return rules.filter((r): r is ShopRule => r.type === 'shop_id').reverse();
}

/** onDelete には useRemoveWithUndo の remove を渡す。削除のあとの取り消しのバーは画面が出す */
export function ShopRuleRow({ rule, onDelete }: { rule: ShopRule; onDelete: (rule: ShopRule) => void }) {
  const name = ruleTitle(rule);
  return (
    <DeleteRow
      label={name}
      onDelete={() => onDelete(rule)}
      deleteLabel={`${name}の除外を削除`}
    />
  );
}
