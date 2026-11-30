// キーワードグループの作成。名前を付けて「作成」で保存する
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, ScrollView } from 'react-native';

import { Button } from '@/components/button';
import { KeywordGroupForm } from '@/features/exclusion/keyword-group-form';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import { createKeywordGroupRule } from '@/lib/exclusion';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

export default function NewGroupScreen() {
  const bottomInset = useScrollBottomInset();
  const router = useRouter();
  const { addRule } = useExclusionRules();
  const [draft, setDraft] = useState(() => createKeywordGroupRule(newRuleId(), ''));
  const [nameError, setNameError] = useState<string | null>(null);

  function create() {
    const name = draft.name.trim();
    if (name === '') {
      const message = 'グループの名前を入力してください';
      setNameError(message);
      AccessibilityInfo.announceForAccessibility(message);
      return;
    }
    addRule({ ...draft, name });
    AccessibilityInfo.announceForAccessibility(`グループ「${name}」を作りました`);
    router.back();
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        ...readableContent,
        padding: spacing.md,
        paddingBottom: spacing.md + bottomInset,
        gap: spacing.lg,
      }}
    >
      <KeywordGroupForm
        value={draft}
        nameError={nameError}
        onChange={(rule) => {
          setDraft(rule);
          if (nameError && rule.name.trim() !== '') setNameError(null);
        }}
      />
      <Button title="作成" onPress={create} />
    </ScrollView>
  );
}
