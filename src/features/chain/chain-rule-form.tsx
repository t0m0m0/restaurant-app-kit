// チェーン除外のルールの編集。しきい値と、「検索結果に表示する」と訂正したブランドの一覧
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';

import { NavigationRow, Section, ToggleRow } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import type { ChainRule } from '@/lib/exclusion';
import { spacing, useColors } from '@/theme';

import { useChainVerdicts } from './chain-context';

export function ChainRuleForm({
  rule,
  onEnabledChange,
}: {
  rule: ChainRule;
  onEnabledChange: (enabled: boolean) => void;
}) {
  const router = useRouter();
  const colors = useColors();
  const { records, setNotChain, saveFailed } = useChainVerdicts();
  // この画面で訂正を取り消したブランドも、戻せるように一覧に残す
  const [shownKeys] = useState(() => new Set(records.filter((r) => r.notChain).map((r) => r.key)));
  const corrected = records
    .filter((r) => r.notChain || shownKeys.has(r.key))
    .sort((a, b) => a.brand.localeCompare(b.brand, 'ja'));

  function toggle(brand: string, notChain: boolean) {
    setNotChain(brand, notChain);
    AccessibilityInfo.announceForAccessibility(
      notChain ? `${brand}を検索結果に表示するとしました` : `${brand}の訂正を取り消しました`,
    );
  }

  return (
    <>
      {saveFailed ? (
        <ThemedText selectable style={{ color: colors.error }} accessibilityLiveRegion="polite">
          チェーンの判定結果を端末に保存できませんでした。アプリを閉じるまでは使えますが、次に開いたときには残っていません。
        </ThemedText>
      ) : null}
      <Section>
        <ToggleRow
          label="チェーン店を除外する"
          value={rule.enabled}
          onValueChange={onEnabledChange}
        />
      </Section>

      <Section
        title="判定のしかた"
        footer="店名から支店名(〇〇店、本店など)を除いた名前をブランド名とします。ブランド辞書にあればチェーン店です。辞書になければ、全国で同じブランド名の店がしきい値以上あるとチェーン店とします。店の数を確かめるのは、1回の検索で10ブランドまでです。"
      >
        <NavigationRow
          label="店の数のしきい値"
          value={`${rule.threshold}店以上`}
          onPress={() =>
            router.push({ pathname: '/rules/chain-threshold', params: { id: rule.id } })
          }
        />
      </Section>

      <Section
        title="検索結果に表示するブランド"
        footer="除外の内訳で「検索結果に表示する」を押したブランドです。スイッチを切ると、またチェーン店として判定します。"
      >
        {corrected.length === 0 ? (
          <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}>
            <ThemedText variant="subhead">まだありません</ThemedText>
          </View>
        ) : null}
        {corrected.map((record) => (
          <ToggleRow
            key={record.key}
            label={record.brand}
            accessibilityLabel={`${record.brand}を検索結果に表示するとする`}
            value={record.notChain}
            onValueChange={(v) => toggle(record.brand, v)}
          />
        ))}
      </Section>
    </>
  );
}
