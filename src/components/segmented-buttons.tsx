// 2〜3個の択一を横に並べる。選んでいるものは薄い朱の面とチェックで示す。作りは Pressable にしている。
// Paper のものは Web で aria-checked を出さず、アイコンの文字が読み上げの名前に混ざり、高さが 40 で 48 に届かないため
// (docs/a11y/phase-paper.md)
import { Pressable, View } from 'react-native';
import { Icon } from 'react-native-paper';

import { minTouchSize, palette, radius, spacing, useColors } from '@/theme';

import { ThemedText } from './themed-text';

/** icon は選んでいないときのアイコン。なくてもよい(選んでいるものには、いつもチェックを出す) */
export type Segment<T extends string> = { value: T; label: string; icon?: string };

export function SegmentedButtons<T extends string>({
  label,
  segments,
  value,
  onSelect,
}: {
  /** グループの読み上げの名前 */
  label: string;
  segments: readonly Segment<T>[];
  value: T;
  onSelect: (value: T) => void;
}) {
  const colors = useColors();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.outline,
        borderCurve: 'continuous',
        backgroundColor: colors.background,
        overflow: 'hidden',
      }}
    >
      {segments.map((segment, i) => {
        const selected = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="radio"
            accessibilityLabel={segment.label}
            accessibilityState={{ checked: selected }}
            // Web では accessibilityState が aria 属性にならないので、直接渡す
            aria-checked={selected}
            onPress={() => onSelect(segment.value)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: minTouchSize,
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              // 折り返せるようにしているので、行の並びも上下の中央に寄せる
              alignContent: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
              paddingHorizontal: spacing.xs,
              paddingVertical: spacing.xs,
              borderLeftWidth: i > 0 ? 1 : 0,
              borderColor: colors.outline,
              backgroundColor: pressed
                ? colors.placeholder
                : selected
                  ? colors.tintContainer
                  : 'transparent',
            })}
          >
            {/* 意味は文字と aria-checked で伝える。Paper の Icon は Web で名前のない画像になるので、読み上げから外す */}
            {selected || segment.icon ? (
              <View aria-hidden>
                <Icon
                  source={selected ? 'check' : segment.icon}
                  size={18}
                  color={selected ? palette['on-tint-container'] : palette.label}
                />
              </View>
            ) : null}
            <ThemedText
              variant="fieldLabel"
              style={{
                fontWeight: '700',
                textAlign: 'center',
                color: selected ? colors.onTintContainer : colors.label,
              }}
            >
              {segment.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}
