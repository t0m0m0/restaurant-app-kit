// 一覧の条件をフォームに戻したとき、戻せなかった項目がある場合の案内(条件の変更のシートと、広い画面の検索結果の左)
import { View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import type { UnknownCondition } from '@/lib/search-conditions';
import { radius, spacing, useColors } from '@/theme';

import { unknownMessage } from './restore-conditions';

export function UnknownConditionsNotice({ unknown }: { unknown: UnknownCondition[] }) {
  const colors = useColors();
  if (unknown.length === 0) return null;
  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        backgroundColor: colors.tertiaryContainer,
      }}
    >
      <Icon name="info" color={colors.onTertiaryContainer} />
      <ThemedText variant="subhead" selectable style={{ flex: 1, color: colors.onTertiaryContainer }}>
        {`前の検索の条件の一部を元に戻せませんでした。${unknownMessage(unknown)}。`}
      </ThemedText>
    </View>
  );
}
