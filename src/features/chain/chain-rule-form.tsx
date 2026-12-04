// 除外ルールの一覧に置く、チェーン店の除外の設定。オンオフ、しきい値、「チェーンではない」と訂正したブランド。
// チェーン除外のルールは削除せず、止めるときはオフにする
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';

import { NavigationRow, Section, ToggleRow } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { chainRuleSummary } from '@/features/exclusion/format';
import type { ChainRule } from '@/lib/exclusion';
import { spacing, useColors } from '@/theme';

import { useChainVerdicts } from './chain-context';

export function ChainRuleSections({
  rule,
  onEnabledChange,
}: {
  /** まだ一度もオンにしていなければ undefined */
  rule: ChainRule | undefined;
  onEnabledChange: (enabled: boolean) => void;
}) {
  const router = useRouter();
  const colors = useColors();
  const { records, setNotChain, saveFailed } = useChainVerdicts();
  // この画面で訂正を取り消したブランドも、戻せるように一覧に残す
  const [shownKeys, setShownKeys] = useState<string[]>([]);
  useEffect(() => {
    setShownKeys((current) => {
      const keys = records.filter((r) => r.notChain && !current.includes(r.key)).map((r) => r.key);
      return keys.length === 0 ? current : [...current, ...keys];
    });
  }, [records]);
  const corrected = records
    .filter((r) => r.notChain || shownKeys.includes(r.key))
    .sort((a, b) => a.brand.localeCompare(b.brand, 'ja'));

  function toggle(brand: string, notChain: boolean) {
    setNotChain(brand, notChain);
    AccessibilityInfo.announceForAccessibility(
      notChain ? `${brand}をチェーンではないとしました` : `${brand}の訂正を取り消しました`,
    );
  }

  return (
    <>
      {saveFailed ? (
        <ThemedText selectable style={{ color: colors.error }} accessibilityLiveRegion="polite">
          チェーンの判定結果を端末に保存できませんでした。アプリを閉じるまでは使えますが、次に開いたときには残っていません。
        </ThemedText>
      ) : null}
      <Section
        title="チェーン店"
        footer={
          rule
            ? '店名から支店名(〇〇店、本店など)を除いた名前をブランド名とします。ブランド辞書にあればチェーン店です。辞書になければ、全国で同じブランド名の店がしきい値以上あるとチェーン店とします。店の数を確かめるのは、1回の検索で10ブランドまでです。'
            : 'ブランド辞書にある店と、全国で同じ名前の店が多い店を外します。'
        }
      >
        <ToggleRow
          label="チェーン店を除外する"
          detail={rule ? chainRuleSummary(rule) : undefined}
          value={rule?.enabled ?? false}
          onValueChange={onEnabledChange}
        />
        {rule ? (
          <NavigationRow
            label="店の数のしきい値"
            value={`${rule.threshold}店以上`}
            onPress={() =>
              router.push({ pathname: '/rules/chain-threshold', params: { id: rule.id } })
            }
          />
        ) : null}
      </Section>

      {rule ? (
        <Section
          title="チェーンではないブランド"
          footer="除外の内訳で「チェーンではない」を押したブランドです。スイッチを切ると、またチェーン店として判定します。"
        >
          {corrected.length === 0 ? (
            <View
              style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}
            >
              <ThemedText variant="subhead">まだありません</ThemedText>
            </View>
          ) : null}
          {corrected.map((record) => (
            <ToggleRow
              key={record.key}
              label={record.brand}
              accessibilityLabel={`${record.brand}をチェーンではないとする`}
              value={record.notChain}
              onValueChange={(v) => toggle(record.brand, v)}
            />
          ))}
        </Section>
      ) : null}

    </>
  );
}
