// キーワードの除外ルールの行。除外ルールの画面(先頭の数件)と、キーワードの一覧の画面(全件)で使う
import { DeleteRow } from '@/components/grouped-list';
import { ruleTitle } from '@/features/exclusion/format';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import type { KeywordRule } from '@/lib/exclusion';

/** 除外ルールの画面に出すキーワードの数。これより多いときは一覧の画面で全件を見る */
export const KEYWORD_PREVIEW_COUNT = 5;

/** キーワードのルールを新しい順に返す。ルールは追加した順に並んでいる */
export function useKeywordRules(): KeywordRule[] {
  const { rules } = useExclusionRules();
  return rules.filter((r): r is KeywordRule => r.type === 'keyword').reverse();
}

/** onDelete には useRemoveWithUndo の remove を渡す。削除のあとの取り消しのバーは画面が出す */
export function KeywordRuleRow({
  rule,
  onDelete,
}: {
  rule: KeywordRule;
  onDelete: (rule: KeywordRule) => void;
}) {
  return (
    <DeleteRow
      label={ruleTitle(rule)}
      onDelete={() => onDelete(rule)}
      deleteLabel={`キーワード「${rule.value}」を削除`}
    />
  );
}
