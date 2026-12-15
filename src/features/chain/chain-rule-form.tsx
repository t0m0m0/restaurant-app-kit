// 除外ルールの一覧に置く、チェーン店の除外の設定。オンオフ、チェーン店(ブランド)の一覧への入口。
// チェーン除外のルールは削除せず、止めるときはオフにする
import { useRouter } from 'expo-router';

import { NavigationRow, Section, ToggleRow } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { chainRuleSummary } from '@/features/exclusion/format';
import type { ChainRule } from '@/lib/exclusion';
import { useColors } from '@/theme';

import { useChainVerdicts } from './chain-context';
import { BRAND_NAMES } from './dictionary';

export function ChainRuleSections({
  rule,
  disabled = false,
  onEnabledChange,
}: {
  /** まだ一度もオンにしていなければ undefined */
  rule: ChainRule | undefined;
  /** 端末からルールを読み込むまでは操作できないようにする */
  disabled?: boolean;
  onEnabledChange: (enabled: boolean) => void;
}) {
  const router = useRouter();
  const colors = useColors();
  const { saveFailed } = useChainVerdicts();

  return (
    <>
      {saveFailed ? (
        <ThemedText selectable style={{ color: colors.error }} accessibilityLiveRegion="polite">
          チェーンの判定結果を端末に保存できませんでした。アプリを閉じるまでは使えますが、次に開いたときには残っていません。
        </ThemedText>
      ) : null}
      <Section
        title="チェーン店"
        footer={rule ? undefined : 'チェーン店の一覧にある店を外します。'}
      >
        <ToggleRow
          label="チェーン店を除外する"
          detail={rule ? chainRuleSummary(rule) : undefined}
          value={rule?.enabled ?? false}
          disabled={disabled}
          onValueChange={onEnabledChange}
        />
        <NavigationRow
          label="チェーン店の一覧"
          value={`${BRAND_NAMES.length}ブランド`}
          accessibilityHint="チェーン店とするブランドの一覧を開きます"
          onPress={() => router.push('/rules/brand-dictionary')}
        />
      </Section>
    </>
  );
}
