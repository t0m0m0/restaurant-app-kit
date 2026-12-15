// キーワードの除外ルールを足す入力欄の状態と処理。除外ルールの画面とホームの「除外キーワードを追加」で同じものを使う。
// 検査(空、正規化して同じキーワード)は src/lib/exclusion の checkKeywordInput。
// 続けて押しても、ルールの追加(addRuleOnce)が同じキーワードを2つ作らない
import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { checkKeywordInput, createKeywordRule } from '@/lib/exclusion';

import { newRuleId, useExclusionRules } from './rules-context';

export function useKeywordAdder() {
  const { rules, addRule } = useExclusionRules();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  /** text: 確定キーで送ったときの入力欄の文字(描き直しを待たずに、押した時点の中身を使う) */
  function add(text: string = value): boolean {
    const check = checkKeywordInput(text, rules);
    if (!check.ok) {
      const message =
        check.reason === 'empty'
          ? '除外するキーワードを入力してください'
          : `「${check.value}」はもう追加しています`;
      setError(message);
      AccessibilityInfo.announceForAccessibility(message);
      return false;
    }
    addRule(createKeywordRule(newRuleId(), check.value));
    setValue('');
    setError(null);
    AccessibilityInfo.announceForAccessibility(`「${check.value}」を含む店を除外します`);
    return true;
  }

  return {
    value,
    error,
    /** 入力が変わったら、前の入力のエラーは消す */
    onChangeText: (text: string) => {
      setValue(text);
      if (error) setError(null);
    },
    add: () => add(),
    /** 空のまま確定キーを押したときは、キーボードを閉じるだけにする */
    onSubmitEditing: (e: { nativeEvent: { text: string } }) => {
      const text = e.nativeEvent.text ?? value;
      if (text.trim() !== '') add(text);
    },
  };
}
