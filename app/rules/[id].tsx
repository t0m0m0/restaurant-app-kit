// ルールの編集。変更はその場で保存する。ルールの種類ごとに入力欄を変える
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { confirmDestructive } from '@/components/confirm-destructive';
import { Section, ToggleRow } from '@/components/grouped-list';
import { MessageState } from '@/components/state-view';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ChainRuleForm } from '@/features/chain/chain-rule-form';
import { ruleTitle } from '@/features/exclusion/format';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { normalizeText, type ExclusionRule } from '@/lib/exclusion';
import { readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

const TITLES: Record<ExclusionRule['type'], string> = {
  keyword: 'キーワード',
  shop_id: '除外した店',
  chain: 'チェーン店',
};

const REMOVE_TITLES: Record<ExclusionRule['type'], string> = {
  keyword: 'このキーワードを削除',
  shop_id: '除外した店の一覧から削除',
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
    confirmDestructive({
      title: `「${name}」を削除しますか?`,
      message: '削除すると元に戻せません。オフにするだけなら、スイッチを使ってください。',
      confirmLabel: '削除',
      onConfirm: () => {
        removeRule(target.id);
        router.back();
      },
    });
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
    case 'keyword': {
      const empty = normalizeText(rule.value) === '';
      body = (
        <>
          <View style={{ gap: spacing.sm }}>
            <TextField
              label="キーワード"
              value={rule.value}
              onChangeText={(value) => updateRule({ ...rule, value })}
              returnKeyType="done"
            />
            {empty ? (
              <ThemedText selectable style={{ color: colors.error, paddingHorizontal: spacing.md }}>
                空のままだと、このキーワードでは何も外しません。
              </ThemedText>
            ) : null}
            <ThemedText variant="footnote" style={{ paddingHorizontal: spacing.md }}>
              店名、お店キャッチ、ジャンルのキャッチ、ジャンル名のどれかにこの文字を含む店を外します。
            </ThemedText>
          </View>
          <Section>
            <ToggleRow
              label="このキーワードを使う"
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
    case 'chain':
      body = <ChainRuleForm rule={rule} onEnabledChange={(v) => setEnabled(rule.id, v)} />;
      break;
  }

  return (
    <>
      <Stack.Screen options={{ title: TITLES[rule.type] }} />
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
        {body}
        {removeButton}
      </ScrollView>
    </>
  );
}
