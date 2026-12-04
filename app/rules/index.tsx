// 除外ルールの管理。店名で外すルールの追加、キーワードグループ、除外した店の一覧。
// 設定画面なので店舗データは出さない(除外した店はユーザーが付けたラベルで出す)。クレジットも出さない
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { NavigationRow, Section, ToggleRow } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { chainRuleSummary, keywordGroupSummary, ruleTitle } from '@/features/exclusion/format';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import { DEFAULT_CHAIN_THRESHOLD } from '@/lib/chain';
import { createNameContainsRule, normalizeText, type ExclusionRule } from '@/lib/exclusion';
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
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  const nameRules = rules.filter((r) => r.type === 'name_contains');
  const groups = rules.filter((r) => r.type === 'keyword_group');
  const shops = rules.filter((r) => r.type === 'shop_id');
  const chainRule = rules.find((r) => r.type === 'chain');

  const open = (rule: ExclusionRule) =>
    router.push({ pathname: '/rules/[id]', params: { id: rule.id } });

  function addName() {
    const value = name.trim();
    let error: string | null = null;
    if (normalizeText(value) === '') {
      error = '店名に含まれる文字を入力してください';
    } else if (nameRules.some((r) => normalizeText(r.value) === normalizeText(value))) {
      error = `「${value}」はもう追加しています`;
    }
    setNameError(error);
    if (error) {
      AccessibilityInfo.announceForAccessibility(error);
      return;
    }
    addRule(createNameContainsRule(newRuleId(), value));
    setName('');
    AccessibilityInfo.announceForAccessibility(`店名に「${value}」を含む店を除外します`);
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
        title="店名で除外"
        footer="店名、お店キャッチ、ジャンルのキャッチ、ジャンル名のどれかに入力した文字を含む店を検索結果に表示しないようにします。"
      >
        {nameRules.length === 0 ? <EmptyRow text="まだありません" /> : null}
        {nameRules.map((rule) => (
          <ToggleRow
            key={rule.id}
            label={ruleTitle(rule)}
            value={rule.enabled}
            onValueChange={(v) => setEnabled(rule.id, v)}
            onOpen={() => open(rule)}
            openHint="ルールの編集画面を開きます"
          />
        ))}
      </Section>
      <View style={{ gap: spacing.sm }}>
        <TextField
          label="店名に含まれる文字"
          placeholder="例: 居酒屋"
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (nameError) setNameError(null);
          }}
          // 空のまま確定キーを押したときは、キーボードを閉じるだけにする
          onSubmitEditing={() => (normalizeText(name) === '' ? undefined : addName())}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
        />
        {nameError ? (
          <ThemedText selectable style={{ color: colors.error, paddingHorizontal: spacing.md }}>
            {nameError}
          </ThemedText>
        ) : null}
        <Button title="店名のルールを追加" variant="secondary" onPress={addName} />
      </View>

      <Section
        title="キーワードグループ"
        footer="単語の束を作り、店名やキャッチなど選んだ項目にどれかを含む店を外します。"
      >
        {groups.length === 0 ? <EmptyRow text="まだありません" /> : null}
        {groups.map((rule) => (
          <ToggleRow
            key={rule.id}
            label={ruleTitle(rule)}
            detail={keywordGroupSummary(rule)}
            value={rule.enabled}
            onValueChange={(v) => setEnabled(rule.id, v)}
            onOpen={() => open(rule)}
            openHint="グループの編集画面を開きます"
          />
        ))}
      </Section>
      <Button
        title="グループを作る"
        variant="secondary"
        onPress={() => router.push('/rules/new-group')}
      />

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
        footer="ここにあるチェーン店は店舗の数によらずチェーン店として検索結果に表示しないようにします。「検索結果に表示する」と訂正したブランドは外しません。"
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
