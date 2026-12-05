// 択一の選択肢をチップで並べる(Material 3 の Filter chip)。
// 見た目は React Native Paper の Chip にそろえ、作りは Pressable にしている。
// Paper の Chip は Web で aria-checked を出さず、選んだかどうかが読み上げに伝わらないため(docs/a11y/phase-paper.md)
// 選択肢が数個で短いもの(距離、予算)に使う。項目が多いものはグループ化したリストの ChoiceRow を使う
import { Pressable, View } from 'react-native';
import { Icon } from 'react-native-paper';

import { minTouchSize, palette, radius, spacing, useColors } from '@/theme';

import { ThemedText } from './themed-text';

export type ChipChoice<T> = { key: string; label: string; value: T };

const CHIP_HEIGHT = 32;
// 見た目は 32 の高さで、押せる範囲は上下に広げて 48 にする(ネイティブ。Web はマウスとキーボードなので見た目のまま)
const slop = (minTouchSize - CHIP_HEIGHT) / 2;

export function ChipGroup<T>({
  title,
  choices,
  value,
  onSelect,
}: {
  title: string;
  choices: readonly ChipChoice<T>[];
  value: T;
  onSelect: (value: T) => void;
}) {
  const colors = useColors();
  return (
    <View style={{ gap: spacing.sm }}>
      <ThemedText
        variant="sectionTitle"
        accessibilityRole="header"
        style={{ paddingHorizontal: spacing.md }}
      >
        {title}
      </ThemedText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={title}
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          // 押せる範囲を上下に広げているので、行の間は重ならないだけ空ける
          columnGap: spacing.sm,
          rowGap: spacing.md,
          paddingHorizontal: spacing.xs,
        }}
      >
        {choices.map((choice) => {
          const selected = choice.value === value;
          return (
            <Pressable
              key={choice.key}
              accessibilityRole="radio"
              accessibilityLabel={choice.label}
              accessibilityState={{ checked: selected }}
              // Web では accessibilityState が aria 属性にならないので、直接渡す
              aria-checked={selected}
              hitSlop={{ top: slop, bottom: slop }}
              onPress={() => onSelect(choice.value)}
              style={({ pressed }) => ({
                minHeight: CHIP_HEIGHT,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs,
                paddingLeft: selected ? spacing.sm : spacing.md - spacing.xs,
                paddingRight: spacing.md - spacing.xs,
                borderRadius: radius.sm,
                borderCurve: 'continuous',
                borderWidth: 1,
                borderColor: selected ? 'transparent' : colors.outline,
                backgroundColor: pressed
                  ? colors.placeholder
                  : selected
                    ? colors.secondaryContainer
                    : 'transparent',
              })}
            >
              {selected ? (
                <Icon source="check" size={18} color={palette['on-secondary-container']} />
              ) : null}
              <ThemedText
                variant="subhead"
                style={{
                  fontWeight: '500',
                  color: selected ? colors.onSecondaryContainer : colors.secondaryLabel,
                }}
              >
                {choice.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
