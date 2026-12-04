// キーワードの除外ルールの行。除外ルールの画面(先頭の数件)と、キーワードの一覧の画面(全件)で使う
import { AccessibilityInfo } from 'react-native';

import { confirmDestructive } from '@/components/confirm-destructive';
import { ToggleRow } from '@/components/grouped-list';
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

export function KeywordRuleRow({ rule }: { rule: KeywordRule }) {
  const { setEnabled, removeRule } = useExclusionRules();
  const title = ruleTitle(rule);

  // title は「「a」を含む」の形でかぎかっこを含むので、確認と読み上げではキーワードの値を使う
  function confirmRemove() {
    confirmDestructive({
      title: `キーワード「${rule.value}」を削除しますか?`,
      message: '削除すると元に戻せません。オフにするだけなら、スイッチを使ってください。',
      confirmLabel: '削除',
      onConfirm: () => {
        removeRule(rule.id);
        AccessibilityInfo.announceForAccessibility(`キーワード「${rule.value}」を削除しました`);
      },
    });
  }

  return (
    <ToggleRow
      label={title}
      value={rule.enabled}
      onValueChange={(v) => setEnabled(rule.id, v)}
      accessibilityLabel={`${title}店を除外する`}
      onDelete={confirmRemove}
      deleteLabel={`キーワード「${rule.value}」を削除`}
    />
  );
}
