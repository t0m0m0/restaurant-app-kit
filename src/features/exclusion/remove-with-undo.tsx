// キーワードと除外した店のルールを削除し、直後に「取り消す」のバーを出す。
// 確認のダイアログは出さない(検索結果で店を除外したときと同じく、取り消しで戻せるようにする)。
// 除外ルールの画面、キーワードの一覧、除外した店の一覧、除外の内訳で使う
import { useState } from "react";

import { UndoBar } from "@/components/undo-bar";
import type { KeywordRule, ShopIdRule } from "@/lib/exclusion";

import { ruleTitle } from "./format";
import { useExclusionRules } from "./rules-context";

type Removed = { rule: KeywordRule | ShopIdRule; index: number };

/** ルールの名前。ruleTitle は「「a」を含む」の形でかぎかっこを含むので、キーワードは値で言う */
function ruleName(rule: KeywordRule | ShopIdRule): string {
  return rule.type === "keyword"
    ? `キーワード「${rule.value}」`
    : `「${ruleTitle(rule)}」`;
}

export function useRemoveWithUndo() {
  const { rules, removeRule, insertRule } = useExclusionRules();
  const [removed, setRemoved] = useState<Removed | null>(null);

  function remove(rule: KeywordRule | ShopIdRule) {
    const index = rules.findIndex((r) => r.id === rule.id);
    if (index < 0) return;
    removeRule(rule.id);
    setRemoved({ rule, index });
  }

  const undoBar = removed ? (
    <UndoBar
      // 続けて削除したときも、新しいバーとして読み上げる
      key={removed.rule.id}
      message={`${ruleName(removed.rule)}を削除しました`}
      onUndo={() => {
        insertRule(removed.rule, removed.index);
        setRemoved(null);
      }}
      onClose={() => setRemoved(null)}
    />
  ) : null;

  return {
    remove,
    undoBar,
    visible: removed !== null,
    dismiss: () => setRemoved(null),
  };
}
