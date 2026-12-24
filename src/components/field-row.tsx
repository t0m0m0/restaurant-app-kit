// 検索の条件の1行。左に項目名、右に枠のある欄を置く(「今回の条件」)。
// 文字が大きくて並べると欄が細くなるときは、項目名を上に置く
import type { ComponentRef, ReactNode, Ref } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { minTouchSize, radius, spacing, stackBelowWidth, useColors, useMounted } from '@/theme';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

/** 項目名の幅。どの行も欄の左端がそろうように決めておく(「予算上限」の4文字が入る) */
const LABEL_WIDTH = 64;

export function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = useMounted() && width / fontScale < stackBelowWidth;
  return (
    <View
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'center',
        columnGap: spacing.sm + spacing.xs,
        rowGap: spacing.xs,
      }}
    >
      {/* 欄の側が同じ名前を持つので、読み上げでは項目名を読ませない */}
      <View aria-hidden importantForAccessibility="no-hide-descendants">
        <ThemedText
          variant="fieldLabel"
          style={stacked ? null : { width: LABEL_WIDTH * Math.min(fontScale, 2) }}
        >
          {label}
        </ThemedText>
      </View>
      <View style={stacked ? null : { flex: 1, minWidth: 0 }}>{children}</View>
    </View>
  );
}

/** 押すと中身を開閉するか、選択の画面を開く欄。選んだ値を太字で、選んでいないときの案内を細字で出す */
export function FieldButton({
  label,
  value,
  placeholder,
  expanded,
  disabled = false,
  accessibilityHint,
  ref,
  onPress,
}: {
  /** 読み上げの名前。左の項目名と同じにする */
  label: string;
  value?: string;
  placeholder: string;
  /** 開閉する欄のとき、開いているか */
  expanded?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  ref?: Ref<ComponentRef<typeof View>>;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={`${label}、${value ?? placeholder}`}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, expanded }}
      aria-expanded={expanded}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: minTouchSize,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.sm,
        paddingLeft: spacing.sm + spacing.xs,
        paddingRight: spacing.sm + spacing.xs,
        borderWidth: 1,
        borderColor: colors.outline,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        backgroundColor: pressed ? colors.placeholder : colors.background,
        opacity: disabled ? 0.45 : 1,
      })}
    >
      <ThemedText
        variant={value ? 'headline' : 'subhead'}
        numberOfLines={2}
        style={{ flex: 1 }}
      >
        {value ?? placeholder}
      </ThemedText>
      <Icon
        name={expanded === undefined ? 'chevron' : expanded ? 'chevronUp' : 'chevronDown'}
      />
    </Pressable>
  );
}
