// ヘッダーの右に置く、文字のボタン
import { Pressable } from 'react-native';

import { minTouchSize, spacing, useColors } from '@/theme';

import { ThemedText } from './themed-text';

export function HeaderButton({
  title,
  accessibilityHint,
  onPress,
}: {
  title: string;
  accessibilityHint?: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      hitSlop={spacing.xs}
      style={({ pressed }) => ({
        minHeight: minTouchSize,
        minWidth: minTouchSize,
        justifyContent: 'center',
        paddingHorizontal: spacing.sm,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {/* ヘッダーの高さは決まっているので、文字が大きくなりすぎないようにする */}
      <ThemedText style={{ color: colors.tint }} maxFontSizeMultiplier={1.6}>
        {title}
      </ThemedText>
    </Pressable>
  );
}
