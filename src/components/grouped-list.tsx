// 設定画面のような、グループ化した行のリスト。検索条件の入力に使う
import { Children, Fragment, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { minTouchSize, radius, spacing, stackBelowWidth, useColors } from '@/theme';

import { Icon } from './icon';
import { ThemedText } from './themed-text';
import { ToggleSwitch } from './toggle-switch';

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

/** 値は右側に出す。expanded を指定すると、その場で開閉する行になる */
export function NavigationRow({
  label,
  value,
  placeholder,
  disabled = false,
  expanded,
  ref,
  accessibilityHint,
  onPress,
}: {
  label: string;
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  expanded?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
  accessibilityHint?: string;
  onPress: () => void;
}) {
  const shown = value ?? placeholder ?? '';
  // 文字が大きいときは、ラベルを1行に置き、値をその下に左寄せで出す。
  // 横に並べたままだと値の欄が細くなり、「1km」が「1」と「km」に割れる
  const { width, fontScale } = useWindowDimensions();
  // 値がない行は、縦に積んでもシェブロンだけの2行目ができるので積まない
  const stacked = width / fontScale < stackBelowWidth && shown !== '';
  const colors = useColors();
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={shown === '' ? label : `${label}、${shown}`}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      aria-expanded={expanded}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        rowStyle,
        { opacity: disabled ? 0.4 : 1 },
        pressed ? { backgroundColor: colors.placeholder } : null,
      ]}
    >
      <ThemedText
        style={
          stacked
            ? { flexBasis: '100%' }
            : // 値がない行は、ラベルを折り返して幅に収める。縮めないと、拡大したときや文字が大きいときに
              // ラベルの終わりが行の外に出て切れる
              shown === ''
              ? { flex: 1 }
              : { flexShrink: 0 }
        }
      >
        {label}
      </ThemedText>
      <View
        style={{
          flexGrow: shown === '' ? 0 : 1,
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
        <Icon name={expanded === undefined ? 'chevron' : expanded ? 'chevronUp' : 'chevronDown'} />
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
  role?: 'radio' | 'checkbox' | 'button';
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'button' ? { selected } : { checked: selected }}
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

/**
 * オンオフの行。行全体がスイッチとして押せる(タップ領域を行の高さにするため)。
 * onOpen を渡すと、左側(ラベル)を押したときに別の画面を開き、スイッチは右側だけになる
 */
export function ToggleRow({
  label,
  detail,
  value,
  onValueChange,
  onOpen,
  openHint,
  accessibilityLabel,
}: {
  label: string;
  detail?: string;
  /** 読み上げの名前。同じ label の行が画面に複数あるときに、何のスイッチかわかるようにする */
  accessibilityLabel?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  onOpen?: () => void;
  openHint?: string;
}) {
  const colors = useColors();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < stackBelowWidth;
  // スイッチは見た目だけに使い、操作と読み上げは囲んだ Pressable が受け持つ
  const toggle = <ToggleSwitch value={value} />;
  const text = (
    <View style={{ flex: 1, gap: spacing.xs }}>
      <ThemedText>{label}</ThemedText>
      {detail ? <ThemedText variant="subhead">{detail}</ThemedText> : null}
    </View>
  );

  if (!onOpen) {
    return (
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={(accessibilityLabel ?? label) + (detail ? `、${detail}` : '')}
        accessibilityState={{ checked: value }}
        onPress={() => onValueChange(!value)}
        style={({ pressed }) => [
          rowStyle,
          pressed ? { backgroundColor: colors.placeholder } : null,
        ]}
      >
        {text}
        {toggle}
      </Pressable>
    );
  }

  return (
    <View
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'center',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={detail ? `${label}、${detail}` : label}
        accessibilityHint={openHint}
        onPress={onOpen}
        style={({ pressed }) => [
          rowStyle,
          { flex: stacked ? undefined : 1, paddingRight: spacing.sm },
          pressed ? { backgroundColor: colors.placeholder } : null,
        ]}
      >
        {text}
        <Icon name="chevron" />
      </Pressable>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={`${label}を使う`}
        accessibilityState={{ checked: value }}
        onPress={() => onValueChange(!value)}
        style={({ pressed }) => [
          rowStyle,
          {
            justifyContent: stacked ? 'space-between' : 'center',
            paddingLeft: stacked ? spacing.md : spacing.sm,
          },
          pressed ? { backgroundColor: colors.placeholder } : null,
        ]}
      >
        {stacked ? <ThemedText variant="subhead">使う</ThemedText> : null}
        {toggle}
      </Pressable>
    </View>
  );
}
