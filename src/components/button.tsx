import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { colors, minTouchSize, radius, spacing } from '@/theme';

import { ThemedText } from './themed-text';

const variants = {
  primary: { backgroundColor: colors.tint, color: colors.onTint },
  secondary: { backgroundColor: colors.groupedRow, color: colors.tint },
} as const;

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
  variant?: keyof typeof variants;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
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
          minHeight: minTouchSize,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.md,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: variants[variant].backgroundColor,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variants[variant].color} />
      ) : (
        <ThemedText
          variant="headline"
          style={{ color: variants[variant].color, textAlign: 'center' }}
        >
          {title}
        </ThemedText>
      )}
    </Pressable>
  );
}
