// キーワードと除外した店のルールを削除する前の確認。除外ルールの画面、キーワードの一覧、除外の内訳で使う
import { AccessibilityInfo } from 'react-native';

import { confirmDestructive } from '@/components/confirm-destructive';
import type { KeywordRule, ShopIdRule } from '@/lib/exclusion';

import { ruleTitle } from './format';

export function confirmRemoveRule(rule: KeywordRule | ShopIdRule, removeRule: (id: string) => void) {
  // ruleTitle は「「a」を含む」の形でかぎかっこを含むので、キーワードは値で言う
  const name = rule.type === 'keyword' ? `キーワード「${rule.value}」` : `「${ruleTitle(rule)}」`;
  confirmDestructive({
    title: `${name}を削除しますか?`,
    message: '削除すると元に戻せません。',
    confirmLabel: '削除',
    onConfirm: () => {
      removeRule(rule.id);
      AccessibilityInfo.announceForAccessibility(`${name}を削除しました`);
    },
  });
}
