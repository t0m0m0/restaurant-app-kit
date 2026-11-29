// 共通コンポーネント。色・余白・文字はすべて src/theme のトークンから取る。
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text as RNText,
  View,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { minTouchSize, radius, space, typography, useTheme, type TypographyVariant } from '@/theme';

type TextProps = RNTextProps & {
  variant?: TypographyVariant;
  tone?: 'primary' | 'secondary' | 'accent' | 'link' | 'danger';
};

export function Text({ variant = 'body', tone = 'primary', style, ...rest }: TextProps) {
  const { colors } = useTheme();
  const color = {
    primary: colors.text,
    secondary: colors.textSecondary,
    accent: colors.accent,
    link: colors.link,
    danger: colors.danger,
  }[tone];
  return <RNText style={[typography[variant] as TextStyle, { color }, style]} {...rest} />;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', disabled, loading, accessibilityHint, style }: ButtonProps) {
  const { colors } = useTheme();
  const isPrimary = variant === 'primary';
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: minTouchSize,
          paddingHorizontal: space.lg,
          paddingVertical: space.md,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isPrimary ? (pressed ? colors.accentPressed : colors.accent) : pressed ? colors.surfacePressed : colors.surface,
          borderWidth: isPrimary ? 0 : 1,
          borderColor: colors.border,
          opacity: inactive ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.onAccent : colors.text} />
      ) : (
        <Text variant="headline" style={{ color: isPrimary ? colors.onAccent : colors.text, textAlign: 'center' }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

type ChoiceProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
};

/** 選択肢のチップ。ラジオボタンとして読み上げる */
export function Choice({ label, selected, onPress, accessibilityLabel }: ChoiceProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: minTouchSize,
        minWidth: minTouchSize,
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        borderRadius: radius.pill,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? colors.selectedBorder : colors.border,
        backgroundColor: selected ? colors.selected : pressed ? colors.surfacePressed : colors.surface,
      })}
    >
      <Text variant="callout" style={{ fontWeight: selected ? '700' : '400' }}>
        {label}
      </Text>
    </Pressable>
  );
}

type RowProps = {
  title: string;
  subtitle?: string;
  onPress: () => void;
  accessibilityHint?: string;
};

/** 一覧の1行(タップで次へ進む) */
export function Row({ title, subtitle, onPress, accessibilityHint }: RowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}、${subtitle}` : title}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: minTouchSize,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: pressed ? colors.surfacePressed : colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      })}
    >
      <View style={{ flex: 1 }}>
        <Text>{title}</Text>
        {subtitle ? (
          <Text variant="footnote" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Text tone="secondary" importantForAccessibility="no" accessibilityElementsHidden>
        ›
      </Text>
    </Pressable>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <Text variant="headline" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** 状態の表示(読み込み中、空、エラー) */
export function StateMessage({ title, message, action }: { title: string; message?: string; action?: ReactNode }) {
  return (
    <View style={{ padding: space.xl, gap: space.md, alignItems: 'center' }} accessibilityLiveRegion="polite">
      <Text variant="headline" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {message ? (
        <Text tone="secondary" style={{ textAlign: 'center' }}>
          {message}
        </Text>
      ) : null}
      {action}
    </View>
  );
}
