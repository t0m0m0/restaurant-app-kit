// 検索結果の件数の帯。「候補 N件」を左に大きく、「N件を除外中」を右に藍の札で並べる。
// 除外の札を押すと「いつも除外するお店」のシートを開く。0件でも出す(除外をどこで変えるかを伝えるため)
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { minTouchSize, radius, spacing, useColors } from '@/theme';

const format = (n: number) => n.toLocaleString('ja-JP');

export function ResultsSummaryBar({
  count,
  fetchedCount,
  excludedCount,
  onOpenExclusions,
}: {
  /** 除外したあとに残った店 */
  count: number;
  /** 読み込んだ店 */
  fetchedCount: number;
  excludedCount: number;
  onOpenExclusions: () => void;
}) {
  const colors = useColors();
  const excluded = excludedCount > 0 ? `${format(excludedCount)}件を除外中` : '除外なし';
  return (
    <View
      style={{
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        flexDirection: 'row',
        // 文字が大きくて並ばないときは、除外の札を次の行に折り返す
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        columnGap: spacing.sm + spacing.xs,
      }}
    >
      <ThemedText
        variant="subhead"
        accessibilityLiveRegion="polite"
        accessibilityLabel={`候補${count}件、${fetchedCount}件中`}
        style={{ color: colors.label, fontWeight: '700' }}
      >
        候補
        <ThemedText variant="count" style={{ fontVariant: ['tabular-nums'] }}>
          {` ${format(count)} `}
        </ThemedText>
        件
        <ThemedText variant="footnote" style={{ fontVariant: ['tabular-nums'] }}>
          {`  ${format(fetchedCount)}件中`}
        </ThemedText>
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${excluded}、いつも除外するお店`}
        accessibilityHint="除外したお店と理由を見て、除外を変えます"
        onPress={onOpenExclusions}
        style={{ minHeight: minTouchSize, justifyContent: 'center' }}
      >
        {({ pressed }) => (
          <View
            style={{
              minHeight: 38,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.xs + 2,
              paddingLeft: spacing.sm + spacing.xs,
              paddingRight: spacing.sm,
              paddingVertical: spacing.xs,
              borderWidth: 1,
              borderColor: colors.excludeOutline,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              backgroundColor: pressed ? colors.excludePressed : colors.excludeContainer,
            }}
          >
            <Icon name="hide" color={colors.exclude} />
            <ThemedText
              variant="subhead"
              style={{ color: colors.exclude, fontWeight: '700', fontVariant: ['tabular-nums'] }}
            >
              {excluded}
            </ThemedText>
            <Icon name="chevronDown" color={colors.exclude} />
          </View>
        )}
      </Pressable>
    </View>
  );
}
