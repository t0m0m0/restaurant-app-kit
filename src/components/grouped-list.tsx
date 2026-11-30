// 設定画面のような、グループ化した行のリスト。検索条件の入力に使う
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { minTouchSize, radius, spacing, stackBelowWidth, useColors } from '@/theme';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

export function Section({
  title,
  footer,
  radioGroup = false,
  children,
}: {
  title?: string;
  footer?: ReactNode;
  /** 中の行が択一の選択肢(ChoiceRow)なら true */
  radioGroup?: boolean;
  children: ReactNode;
}) {
  const rows = Children.toArray(children);
  const colors = useColors();
  return (
    <View style={{ gap: spacing.sm }}>
      {title ? (
        <ThemedText
          variant="footnote"
          accessibilityRole="header"
          style={{ paddingHorizontal: spacing.md }}
        >
          {title}
        </ThemedText>
      ) : null}
      <View
        accessibilityRole={radioGroup ? 'radiogroup' : undefined}
        accessibilityLabel={radioGroup ? title : undefined}
        style={{
          backgroundColor: colors.groupedRow,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          overflow: 'hidden',
        }}
      >
        {rows.map((row, i) => (
          <Fragment key={i}>
            {i > 0 ? (
              <View
                style={{
                  height: 1,
                  marginLeft: spacing.md,
                  backgroundColor: colors.separator,
                }}
              />
            ) : null}
            {row}
          </Fragment>
        ))}
      </View>
      {typeof footer === 'string' ? (
        <ThemedText variant="footnote" style={{ paddingHorizontal: spacing.md }}>
          {footer}
        </ThemedText>
      ) : (
        footer
      )}
    </View>
  );
}

const rowStyle = {
  minHeight: minTouchSize,
  paddingVertical: spacing.sm + spacing.xs,
  paddingHorizontal: spacing.md,
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: spacing.sm,
  rowGap: spacing.xs,
} as const;

/** 押すと別の画面を開く行。値は右側に出す */
export function NavigationRow({
  label,
  value,
  placeholder,
  disabled = false,
  accessibilityHint,
  onPress,
}: {
  label: string;
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  accessibilityHint?: string;
  onPress: () => void;
}) {
  const shown = value ?? placeholder ?? '';
  // 文字が大きいときは、ラベルを1行に置き、値をその下に左寄せで出す。
  // 横に並べたままだと値の欄が細くなり、「1km」が「1」と「km」に割れる
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < stackBelowWidth;
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}、${shown}`}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        rowStyle,
        { opacity: disabled ? 0.4 : 1 },
        pressed ? { backgroundColor: colors.placeholder } : null,
      ]}
    >
      <ThemedText style={stacked ? { flexBasis: '100%' } : { flexShrink: 0 }}>{label}</ThemedText>
      <View
        style={{
          flexGrow: 1,
          flexShrink: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: stacked ? 'space-between' : 'flex-end',
          gap: spacing.xs,
        }}
      >
        <ThemedText
          style={{
            flexShrink: 1,
            textAlign: stacked ? 'left' : 'right',
            color: value ? colors.label : colors.secondaryLabel,
          }}
        >
          {shown}
        </ThemedText>
        <Icon name="chevron" />
      </View>
    </Pressable>
  );
}

/** 選択肢の1つ。選ばれていればチェックを出す */
export function ChoiceRow({
  label,
  detail,
  selected,
  role = 'radio',
  onPress,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  role?: 'radio' | 'button';
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { checked: selected } : { selected }}
      onPress={onPress}
      style={({ pressed }) => [rowStyle, pressed ? { backgroundColor: colors.placeholder } : null]}
    >
      <View style={{ flex: 1, gap: spacing.xs }}>
        <ThemedText>{label}</ThemedText>
        {detail ? <ThemedText variant="subhead">{detail}</ThemedText> : null}
      </View>
      <View style={{ minWidth: 20, alignItems: 'center' }}>
        {selected ? <Icon name="check" color={colors.tint} /> : null}
      </View>
    </Pressable>
  );
}
