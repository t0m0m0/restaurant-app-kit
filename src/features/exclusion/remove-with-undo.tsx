// キーワードと除外した店のルールを削除し、直後に「取り消す」のバーを出す。
// 確認のダイアログは出さない(検索結果で店を除外したときと同じく、取り消しで戻せるようにする)。
// 「いつも除外するお店」のキーワードの札(ホーム、除外のシート、広い画面の検索結果)と、個別に除外した店の一覧で使う
import { useState } from 'react';

import { UndoBar } from '@/components/undo-bar';
import type { KeywordRule, ShopIdRule } from '@/lib/exclusion';

import { ruleTitle } from './format';
import { sameRule, useExclusionRules } from './rules-context';

/** precedingIds: 削除したときに前にあったルールの id。取り消すときの位置に使う */
type Removed = { rule: KeywordRule | ShopIdRule; precedingIds: string[] };

/** ルールの名前。ruleTitle は「「a」を含む」の形でかぎかっこを含むので、キーワードは値で言う */
function ruleName(rule: KeywordRule | ShopIdRule): string {
  return rule.type === 'keyword' ? `キーワード「${rule.value}」` : `「${ruleTitle(rule)}」`;
}

/**
 * bottomOffset: 画面の下に固定したボタンの高さ。取り消しのバーをその上に出す。
 * fill: 置いた枠の幅いっぱいに出す(シートの中)
 */
export function useRemoveWithUndo({
  bottomOffset = 0,
  fill = false,
}: { bottomOffset?: number; fill?: boolean } = {}) {
  const { rules, removeRule, insertRule } = useExclusionRules();
  const [removed, setRemoved] = useState<Removed | null>(null);

  function remove(rule: KeywordRule | ShopIdRule) {
    const index = rules.findIndex((r) => r.id === rule.id);
    if (index < 0) return;
    removeRule(rule.id);
    setRemoved({ rule, precedingIds: rules.slice(0, index).map((r) => r.id) });
  }

  // 削除のあとに同じ内容のルールを追加し直したら、取り消すものはもうないので、バーを出さない
  const pending = removed && !rules.some((r) => sameRule(r, removed.rule)) ? removed : null;

  const undoBar = pending ? (
    <UndoBar
      // 続けて削除したときも、新しいバーとして読み上げる
      key={pending.rule.id}
      bottomOffset={bottomOffset}
      fill={fill}
      message={`${ruleName(pending.rule)}を削除しました`}
      onUndo={() => {
        insertRule(pending.rule, pending.precedingIds);
        setRemoved(null);
      }}
      onClose={() => setRemoved(null)}
    />
  ) : null;

  return {
    remove,
    undoBar,
    visible: pending !== null,
    dismiss: () => setRemoved(null),
  };
}
