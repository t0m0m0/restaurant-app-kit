// 設定画面のような、グループ化した行のリスト。検索条件の入力に使う
import { Children, Fragment, useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { minTouchSize, radius, spacing, stackBelowWidth, useColors } from '@/theme';

import { Icon } from './icon';
import { ThemedText } from './themed-text';
import { ToggleSwitch, type SwitchTone } from './toggle-switch';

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
          variant="sectionTitle"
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

/**
 * 値は右側に出す。expanded を指定すると、その場で開閉する行になる。
 * detail はラベルの下に左寄せで出す補足。右に置くと長い文が折り返して読みにくいときに使う
 */
export function NavigationRow({
  label,
  detail,
  value,
  placeholder,
  disabled = false,
  expanded,
  ref,
  accessibilityHint,
  onPress,
}: {
  label: string;
  detail?: string;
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
  // Web はサーバーで描いた HTML(画面の幅を 0 として描く)を引き継ぐので、画面に出るまでは積まない。
  // 最初から幅で分けると、サーバーの「積む」形の style がブラウザに残り、広い画面でも値がラベルの下に出る
  // (React の hydration は食い違った style を直さない。src/components/bottom-action.tsx と同じ)
  const [mounted, setMounted] = useState(process.env.EXPO_OS !== 'web');
  useEffect(() => {
    setMounted(true);
  }, []);
  // 値がない行は、縦に積んでもシェブロンだけの2行目ができるので積まない
  const stacked = mounted && width / fontScale < stackBelowWidth && shown !== '';
  const colors = useColors();
  if (detail !== undefined) {
    return (
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={detail === '' ? label : `${label}、${detail}`}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          rowStyle,
          { flexWrap: 'nowrap', opacity: disabled ? 0.4 : 1 },
          pressed ? { backgroundColor: colors.placeholder } : null,
        ]}
      >
        <View style={{ flex: 1, gap: spacing.xs }}>
          <ThemedText>{label}</ThemedText>
          {detail ? <ThemedText variant="subhead">{detail}</ThemedText> : null}
        </View>
        <Icon name="chevron" />
      </Pressable>
    );
  }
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
  disabled = false,
  onPress,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  role?: 'radio' | 'checkbox' | 'button';
  /** 選べない行。読み上げにも無効と伝える */
  disabled?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={
        role === 'button' ? { selected, disabled } : { checked: selected, disabled }
      }
      disabled={disabled}
      // Web では accessibilityState が aria 属性にならないので、直接渡す
      aria-checked={role === 'button' ? undefined : selected}
      aria-selected={role === 'button' ? selected : undefined}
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

/** オンオフの行。行全体がスイッチとして押せる(タップ領域を行の高さにするため) */
export function ToggleRow({
  label,
  detail,
  value,
  onValueChange,
  accessibilityLabel,
  disabled = false,
  tone,
}: {
  label: string;
  detail?: string;
  /** スイッチの色。除外のオンオフには exclude(藍)を使う */
  tone?: SwitchTone;
  /** 読み上げの名前。同じ label の行が画面に複数あるときに、何のスイッチかわかるようにする */
  accessibilityLabel?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** 操作できないとき(読み込み中など)。読み上げにも無効と伝える */
  disabled?: boolean;
}) {
  const colors = useColors();
  // スイッチは見た目だけに使い、操作と読み上げは囲んだ Pressable が受け持つ
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={(accessibilityLabel ?? label) + (detail ? `、${detail}` : '')}
      accessibilityState={{ checked: value, disabled }}
      // Web では accessibilityState が aria 属性にならないので、直接渡す
      aria-checked={value}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={({ pressed }) => [
        rowStyle,
        { opacity: disabled ? 0.4 : 1 },
        pressed ? { backgroundColor: colors.placeholder } : null,
      ]}
    >
      <View style={{ flex: 1, gap: spacing.xs }}>
        <ThemedText>{label}</ThemedText>
        {detail ? <ThemedText variant="subhead">{detail}</ThemedText> : null}
      </View>
      <ToggleSwitch value={value} tone={tone} />
    </Pressable>
  );
}

/**
 * その場で中身を開閉する行(右端に + と −)。開いた中身は、この行のすぐ下に呼び出し側が置く。
 * 開いているかどうかは aria-expanded で読み上げに伝える
 */
export function DisclosureRow({
  label,
  expanded,
  accessibilityLabel,
  ref,
  onPress,
}: {
  label: string;
  ref?: Ref<ComponentRef<typeof View>>;
  expanded: boolean;
  /** 読み上げの名前。見た目の label と違う言い方にしたいとき */
  accessibilityLabel?: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ expanded }}
      aria-expanded={expanded}
      onPress={onPress}
      style={({ pressed }) => [
        rowStyle,
        { flexWrap: 'nowrap' },
        pressed ? { backgroundColor: colors.placeholder } : null,
      ]}
    >
      <ThemedText style={{ flex: 1 }}>{label}</ThemedText>
      <Icon name={expanded ? 'minus' : 'plus'} color={colors.label} />
    </Pressable>
  );
}

/** 名前と、右端の削除ボタンだけの行。オンオフはない。削除ボタンは行の高さいっぱいで押せる */
export function DeleteRow({
  label,
  onDelete,
  deleteLabel,
}: {
  label: string;
  onDelete: () => void;
  /** 削除のボタンの読み上げの名前。省略すると「<label>を削除」 */
  deleteLabel?: string;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
      <View style={[rowStyle, { flex: 1, paddingRight: spacing.sm }]}>
        <ThemedText style={{ flex: 1 }}>{label}</ThemedText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={deleteLabel ?? `${label}を削除`}
        onPress={onDelete}
        style={({ pressed }) => ({
          minWidth: minTouchSize + spacing.sm,
          minHeight: minTouchSize,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? colors.placeholder : undefined,
        })}
      >
        <Icon name="trash" size={20} color={colors.error} />
      </Pressable>
    </View>
  );
}
