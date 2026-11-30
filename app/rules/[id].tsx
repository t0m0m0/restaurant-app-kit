// ルールの編集。変更はその場で保存する。ルールの種類ごとに入力欄を変える
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { Section, ToggleRow } from '@/components/grouped-list';
import { MessageState } from '@/components/state-view';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ruleTitle } from '@/features/exclusion/format';
import { KeywordGroupForm } from '@/features/exclusion/keyword-group-form';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { normalizeText, type ExclusionRule } from '@/lib/exclusion';
import { spacing, useColors, useScrollBottomInset } from '@/theme';

const TITLES: Record<ExclusionRule['type'], string> = {
  name_contains: '店名のルール',
  shop_id: '除外した店',
  keyword_group: 'キーワードグループ',
  chain: 'チェーン店',
};

const REMOVE_TITLES: Record<ExclusionRule['type'], string> = {
  name_contains: 'このルールを削除',
  shop_id: '除外した店の一覧から削除',
  keyword_group: 'このグループを削除',
  chain: 'このルールを削除',
};

export default function RuleScreen() {
  const bottomInset = useScrollBottomInset();
  const router = useRouter();
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { rules, updateRule, removeRule, setEnabled } = useExclusionRules();
  const rule = rules.find((r) => r.id === id);

  if (!rule) {
    return (
      <MessageState
        title="ルールがありません"
        message="削除したか、まだ読み込んでいません。"
        actionTitle="戻る"
        onAction={() => router.back()}
      />
    );
  }

  function confirmRemove(target: ExclusionRule) {
    const name = ruleTitle(target);
    Alert.alert(
      `「${name}」を削除しますか?`,
      '削除すると元に戻せません。オフにするだけなら、スイッチを使ってください。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: () => {
            removeRule(target.id);
            router.back();
          },
        },
      ],
    );
  }

  const removeButton = (
    <Button
      title={REMOVE_TITLES[rule.type]}
      variant="destructive"
      onPress={() => confirmRemove(rule)}
    />
  );

  let body: React.ReactNode;
  switch (rule.type) {
    case 'name_contains': {
      const empty = normalizeText(rule.value) === '';
      body = (
        <>
          <View style={{ gap: spacing.sm }}>
            <TextField
              label="店名に含まれる文字"
              value={rule.value}
              onChangeText={(value) => updateRule({ ...rule, value })}
              returnKeyType="done"
            />
            {empty ? (
              <ThemedText selectable style={{ color: colors.error, paddingHorizontal: spacing.md }}>
                空のままだと、このルールでは何も外しません。
              </ThemedText>
            ) : null}
          </View>
          <Section>
            <ToggleRow
              label="このルールを使う"
              value={rule.enabled}
              onValueChange={(v) => setEnabled(rule.id, v)}
            />
          </Section>
        </>
      );
      break;
    }
    case 'shop_id':
      body = (
        <>
          <View style={{ gap: spacing.sm }}>
            <TextField
              label="ラベル"
              value={rule.label}
              onChangeText={(label) => updateRule({ ...rule, label })}
              returnKeyType="done"
            />
            <ThemedText variant="footnote" style={{ paddingHorizontal: spacing.md }}>
              ラベルはこの画面で見分けるためだけに使います。最初は除外したときの店名です。
            </ThemedText>
          </View>
          <Section>
            <ToggleRow
              label="この店を除外する"
              value={rule.enabled}
              onValueChange={(v) => setEnabled(rule.id, v)}
            />
          </Section>
        </>
      );
      break;
    case 'keyword_group':
      body = <KeywordGroupForm value={rule} onChange={updateRule} />;
      break;
    case 'chain':
      body = (
        <Section>
          <ToggleRow
            label="チェーン店を除外する"
            value={rule.enabled}
            onValueChange={(v) => setEnabled(rule.id, v)}
          />
        </Section>
      );
      break;
  }

  return (
    <>
      <Stack.Screen options={{ title: TITLES[rule.type] }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: spacing.md,
          paddingBottom: spacing.md + bottomInset,
          gap: spacing.lg,
        }}
      >
        {body}
        {removeButton}
      </ScrollView>
    </>
  );
}
