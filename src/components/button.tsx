import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { minTouchSize, radius, spacing, useColors, type Colors } from '@/theme';

import { ThemedText } from './themed-text';

type Variant = 'primary' | 'secondary' | 'destructive';

function variantColors(colors: Colors, variant: Variant) {
  switch (variant) {
    case 'primary':
      return { backgroundColor: colors.tint, color: colors.onTint };
    case 'secondary':
      return { backgroundColor: colors.groupedRow, color: colors.tint };
    case 'destructive':
      return { backgroundColor: colors.groupedRow, color: colors.error };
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
          minHeight: minTouchSize,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.md,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.backgroundColor,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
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
