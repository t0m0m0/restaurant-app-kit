// ボタン。React Native Paper の Button(Material 3)を使う。
// primary は塗り(contained)、secondary は控えめな塗り(contained-tonal)、destructive は枠線とエラーの色
import type { StyleProp, ViewStyle } from 'react-native';
import { Button as PaperButton } from 'react-native-paper';

import { minTouchSize, spacing, type, useColors } from '@/theme';

type Variant = 'primary' | 'secondary' | 'destructive';

const MODE = {
  primary: 'contained',
  secondary: 'contained-tonal',
  destructive: 'outlined',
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
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const colors = useColors();
  const inactive = disabled || loading;
  return (
    <PaperButton
      mode={MODE[variant]}
      loading={loading}
      disabled={inactive}
      onPress={onPress}
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      textColor={variant === 'destructive' ? String(colors.error) : undefined}
      // 文字が大きいときに折り返せるよう、高さは固定せず最小の高さだけ決める
      contentStyle={{ minHeight: minTouchSize, paddingVertical: spacing.xs }}
      labelStyle={{ ...type.headline, marginVertical: spacing.sm, textAlign: 'center' }}
      style={style}
    >
      {title}
    </PaperButton>
  );
}
