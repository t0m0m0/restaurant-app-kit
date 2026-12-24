// ボタン。角丸は小さく、文字は太字。
// Paper の Button は文言を1行に固定するので、文字を大きくしたときに「ホットペッパーで予約する」が切れる。Pressable で作る。
// primary は朱の塗り(画面で一番大事な操作に1つだけ)、secondary は枠線、exclude は藍の塗り(除外の操作)
import { ActivityIndicator, Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { minTouchSize, radius, spacing, useColors, type Colors } from '@/theme';

import { Icon, type IconName } from './icon';
import { ThemedText } from './themed-text';

type Variant = 'primary' | 'secondary' | 'exclude';

function variantColors(colors: Colors, variant: Variant) {
  switch (variant) {
    case 'primary':
      return { backgroundColor: colors.tint, color: colors.onTint, borderColor: colors.tint };
    case 'secondary':
      return { backgroundColor: colors.background, color: colors.label, borderColor: colors.outline };
    case 'exclude':
      return { backgroundColor: colors.exclude, color: colors.onExclude, borderColor: colors.exclude };
  }
}

export function Button({
  title,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  accessibilityHint,
  style,
  onPress,
}: {
  title: string;
  variant?: Variant;
  /** 文字の左に置く飾りのアイコン */
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const colors = variantColors(useColors(), variant);
  const inactive = disabled || loading;
  const primary = variant === 'primary';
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
          // 文字が大きいときに折り返せるよう、高さは固定せず最小の高さだけ決める。主なボタンは一回り大きくする
          minHeight: primary ? 56 : minTouchSize,
          paddingVertical: spacing.sm,
          paddingHorizontal: primary ? spacing.lg : spacing.md,
          borderRadius: radius.md,
          borderCurve: 'continuous',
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
        // 名前はボタンの accessibilityLabel で伝える。回る印は名前のない進み具合の表示になるので、読み上げから外す
        <View aria-hidden>
          <ActivityIndicator color={colors.color} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {icon ? <Icon name={icon} color={colors.color} /> : null}
          <ThemedText
            variant={primary ? 'cardTitle' : 'headline'}
            style={{ color: colors.color, textAlign: 'center', flexShrink: 1 }}
          >
            {title}
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}
