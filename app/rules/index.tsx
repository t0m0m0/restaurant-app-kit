// 除外ルールの管理。キーワードの追加と削除、除外した店の一覧と削除、チェーン店の除外の設定。
// ルールごとの詳細の画面は作らず、オンオフと削除はこの一覧の各行でする。
// 設定画面なので店舗データは出さない(除外した店はユーザーが付けたラベルで出す)。クレジットも出さない
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { confirmDestructive } from '@/components/confirm-destructive';
import { NavigationRow, Section, ToggleRow } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ChainRuleSections } from '@/features/chain/chain-rule-form';
import { ruleTitle } from '@/features/exclusion/format';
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
  const bottomInset = useScrollBottomInset();
  const router = useRouter();
  const colors = useColors();
  const { rules, setEnabled, addRule, removeRule, saveFailed } = useExclusionRules();
  const [keyword, setKeyword] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);

  const keywords = rules.filter((r) => r.type === 'keyword');
  const shops = rules.filter((r) => r.type === 'shop_id');
  const chainRule = rules.find((r): r is ChainRule => r.type === 'chain');

  function confirmRemove(rule: ExclusionRule) {
    const name = ruleTitle(rule);
    confirmDestructive({
      title: rule.type === 'shop_id' ? `「${name}」を除外した店から削除しますか?` : `「${name}」を削除しますか?`,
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

      <Section
        title="キーワードで除外"
        footer="店名、お店キャッチ、ジャンルのキャッチ、ジャンル名のどれかに入力した文字を含む店を外します。ひらがなとカタカナ、全角と半角、空白の違いは区別しません。"
      >
        {keywords.length === 0 ? <EmptyRow text="まだありません" /> : null}
        {keywords.map((rule) => (
          <ToggleRow
            key={rule.id}
            label={ruleTitle(rule)}
            value={rule.enabled}
            onValueChange={(v) => setEnabled(rule.id, v)}
            accessibilityLabel={`${ruleTitle(rule)}店を除外する`}
            onDelete={() => confirmRemove(rule)}
            deleteLabel={`キーワード「${rule.value}」を削除`}
          />
        ))}
      </Section>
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
        title="除外した店"
        footer="検索結果で左にスワイプするか、店舗詳細の「この店を除外」で追加します。ごみ箱のボタンで一覧から削除します。"
      >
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

      <Section title="このアプリについて">
        <NavigationRow
          label="このアプリの収益について"
          onPress={() => router.push('/about-revenue')}
        />
        <NavigationRow
          label="プライバシーポリシー"
          onPress={() => router.push('/privacy')}
        />
        <NavigationRow label="問い合わせ" onPress={() => router.push('/support')} />
        <NavigationRow label="ライセンス" onPress={() => router.push('/licenses')} />
      </Section>
    </ScrollView>
  );
}
