// 除外ルールの管理。キーワードの追加、除外した店の一覧、チェーン店の除外。
// 設定画面なので店舗データは出さない(除外した店はユーザーが付けたラベルで出す)。クレジットも出さない
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { NavigationRow, Section, ToggleRow } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { chainRuleSummary, ruleTitle } from '@/features/exclusion/format';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import { DEFAULT_CHAIN_THRESHOLD } from '@/lib/chain';
import { createKeywordRule, normalizeText, type ExclusionRule } from '@/lib/exclusion';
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
  const { rules, setEnabled, addRule, saveFailed } = useExclusionRules();
  const [keyword, setKeyword] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);

  const keywords = rules.filter((r) => r.type === 'keyword');
  const shops = rules.filter((r) => r.type === 'shop_id');
  const chainRule = rules.find((r) => r.type === 'chain');

  const open = (rule: ExclusionRule) =>
    router.push({ pathname: '/rules/[id]', params: { id: rule.id } });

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
            onOpen={() => open(rule)}
            openHint="キーワードの編集画面を開きます"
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
        footer="検索結果で左にスワイプするか、店舗詳細の「この店を除外」で追加します。"
      >
        {shops.length === 0 ? <EmptyRow text="まだありません" /> : null}
        {shops.map((rule) => (
          <ToggleRow
            key={rule.id}
            label={ruleTitle(rule)}
            value={rule.enabled}
            onValueChange={(v) => setEnabled(rule.id, v)}
            onOpen={() => open(rule)}
            openHint="ラベルの変更と削除の画面を開きます"
          />
        ))}
      </Section>

      <Section
        title="チェーン店"
        footer="ブランド辞書にある店と、全国で同じ名前の店が多い店を外します。チェーンではない店は、ルールの画面か除外の内訳で訂正できます。"
      >
        <ToggleRow
          label="チェーン店の除外"
          detail={chainRule ? chainRuleSummary(chainRule) : undefined}
          value={chainRule?.enabled ?? false}
          onValueChange={setChainEnabled}
          onOpen={chainRule ? () => open(chainRule) : undefined}
          openHint="しきい値と訂正したブランドの画面を開きます"
        />
      </Section>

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
