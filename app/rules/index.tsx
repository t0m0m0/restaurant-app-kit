// 除外ルールの管理。キーワードの追加と削除、除外した店の一覧と削除、チェーン店の除外の設定。
// ルールごとの詳細の画面は作らず、オンオフと削除はこの一覧の各行でする。
// キーワードは入力欄の下に新しい順で数件だけ出し、全件は「すべてのキーワード」の画面で見る。
// 設定画面なので店舗データは出さない(除外した店はユーザーが付けたラベルで出す)。クレジットも出さない
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { AccessibilityInfo, ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { confirmDestructive } from '@/components/confirm-destructive';
import { NavigationRow, Section, ToggleRow } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ChainRuleSections } from '@/features/chain/chain-rule-form';
import { ruleTitle } from '@/features/exclusion/format';
import {
  KEYWORD_PREVIEW_COUNT,
  KeywordRuleRow,
  useKeywordRules,
} from '@/features/exclusion/keyword-rows';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import { DEFAULT_CHAIN_THRESHOLD } from '@/lib/chain';
import {
  createKeywordRule,
  normalizeText,
  type ChainRule,
  type ExclusionRule,
} from '@/lib/exclusion';
import { readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

function EmptyRow({ text }: { text: string }) {
  return (
    <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}>
      <ThemedText variant="subhead">{text}</ThemedText>
    </View>
  );
}

export default function RulesScreen() {
  const router = useRouter();
  const bottomInset = useScrollBottomInset();
  const colors = useColors();
  const { rules, setEnabled, addRule, removeRule, saveFailed } = useExclusionRules();
  const [keyword, setKeyword] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);

  const keywords = useKeywordRules();
  const shops = rules.filter((r) => r.type === 'shop_id');
  const chainRule = rules.find((r): r is ChainRule => r.type === 'chain');

  function confirmRemove(rule: ExclusionRule) {
    const name = ruleTitle(rule);
    confirmDestructive({
      title: `「${name}」を除外した店から削除しますか?`,
      message: '削除すると元に戻せません。オフにするだけなら、スイッチを使ってください。',
      confirmLabel: '削除',
      onConfirm: () => {
        removeRule(rule.id);
        AccessibilityInfo.announceForAccessibility(`「${name}」を削除しました`);
      },
    });
  }

  function addKeyword() {
    const value = keyword.trim();
    let error: string | null = null;
    if (normalizeText(value) === '') {
      error = '除外するキーワードを入力してください';
    } else if (keywords.some((r) => normalizeText(r.value) === normalizeText(value))) {
      error = `「${value}」はもう追加しています`;
    }
    setKeywordError(error);
    if (error) {
      AccessibilityInfo.announceForAccessibility(error);
      return;
    }
    addRule(createKeywordRule(newRuleId(), value));
    setKeyword('');
    AccessibilityInfo.announceForAccessibility(`「${value}」を含む店を除外します`);
  }

  // チェーン除外のルールは1つだけ。初めてオンにしたときに作る
  function setChainEnabled(enabled: boolean) {
    if (chainRule) {
      setEnabled(chainRule.id, enabled);
    } else if (enabled) {
      addRule({ id: newRuleId(), type: 'chain', threshold: DEFAULT_CHAIN_THRESHOLD, enabled: true });
    }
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
      {saveFailed ? (
        <ThemedText selectable style={{ color: colors.error }} accessibilityLiveRegion="polite">
          除外ルールを端末に保存できませんでした。アプリを閉じるまでは使えますが、次に開いたときには残っていません。
        </ThemedText>
      ) : null}

      <View style={{ gap: spacing.sm }}>
        <TextField
          label="除外するキーワード"
          placeholder="例: 居酒屋、もつ鍋"
          value={keyword}
          onChangeText={(t) => {
            setKeyword(t);
            if (keywordError) setKeywordError(null);
          }}
          // 空のまま確定キーを押したときは、キーボードを閉じるだけにする
          onSubmitEditing={() => (normalizeText(keyword) === '' ? undefined : addKeyword())}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
        />
        {keywordError ? (
          <ThemedText selectable style={{ color: colors.error, paddingHorizontal: spacing.md }}>
            {keywordError}
          </ThemedText>
        ) : null}
        <Button title="キーワードを追加" variant="secondary" onPress={addKeyword} />
      </View>
      <Section
        title="キーワードで除外"
        footer="店名、お店キャッチ、ジャンルのキャッチ、ジャンル名のどれかに入力した文字を含む店を外します。ひらがなとカタカナ、全角と半角、空白の違いは区別しません。"
      >
        {keywords.length === 0 ? <EmptyRow text="まだありません" /> : null}
        {keywords.slice(0, KEYWORD_PREVIEW_COUNT).map((rule) => (
          <KeywordRuleRow key={rule.id} rule={rule} />
        ))}
        {keywords.length > KEYWORD_PREVIEW_COUNT ? (
          <NavigationRow
            label="すべてのキーワード"
            value={`${keywords.length}件`}
            onPress={() => router.push('/rules/keywords')}
          />
        ) : null}
      </Section>

      <Section title="除外した店">
        {shops.length === 0 ? <EmptyRow text="まだありません" /> : null}
        {shops.map((rule) => (
          <ToggleRow
            key={rule.id}
            label={ruleTitle(rule)}
            value={rule.enabled}
            onValueChange={(v) => setEnabled(rule.id, v)}
            accessibilityLabel={`${ruleTitle(rule)}を除外する`}
            onDelete={() => confirmRemove(rule)}
            deleteLabel={`${ruleTitle(rule)}を除外した店から削除`}
          />
        ))}
      </Section>

      <ChainRuleSections rule={chainRule} onEnabledChange={setChainEnabled} />
    </ScrollView>
  );
}
