// ボタン(Material 3 の Common button)。見た目は React Native Paper の Button にそろえ、作りは Pressable にしている。
// Paper の Button は文言を1行に固定するので、文字を大きくしたときに「ホットペッパーで予約する」が切れるため。
// primary は塗り(Filled)、secondary は控えめな塗り(Tonal)、outlined は枠線と朱の文字(Outlined)、
// destructive は枠線とエラーの色(Outlined)
import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { minTouchSize, radius, spacing, useColors, type Colors } from '@/theme';

import { ThemedText } from './themed-text';

type Variant = 'primary' | 'secondary' | 'outlined' | 'destructive';

function variantColors(colors: Colors, variant: Variant) {
  switch (variant) {
    case 'primary':
      return { backgroundColor: colors.tint, color: colors.onTint, borderColor: 'transparent' };
    case 'secondary':
      return {
        backgroundColor: colors.secondaryContainer,
        color: colors.onSecondaryContainer,
        borderColor: 'transparent',
      };
    case 'outlined':
      return { backgroundColor: 'transparent', color: colors.tint, borderColor: colors.tint };
    case 'destructive':
      return { backgroundColor: 'transparent', color: colors.error, borderColor: colors.outline };
  }
}

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled = false,
  accessibilityHint,
  style,
  onPress,
}: {
  title: string;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const colors = variantColors(useColors(), variant);
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        {
          // 文字が大きいときに折り返せるよう、高さは固定せず最小の高さだけ決める
          minHeight: minTouchSize,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.lg,
          borderRadius: radius.full,
          borderWidth: 1,
          borderColor: colors.borderColor,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.backgroundColor,
          opacity: disabled ? 0.38 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.color} />
      ) : (
        <ThemedText variant="headline" style={{ color: colors.color, textAlign: 'center' }}>
          {title}
        </ThemedText>
      )}
    </Pressable>
  );
}
