// 文字を入力する欄。ラベルは見出しとして上に出し、スクリーンリーダーにも同じ名前で読ませる
import { TextInput, View, type TextInputProps } from 'react-native';

import { minTouchSize, radius, spacing, type, useColors } from '@/theme';

import { ThemedText } from './themed-text';

type Props = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  label: string;
  /** ラベルを画面に出さず、読み上げだけにする(行の中に置くとき) */
  hideLabel?: boolean;
};

export function TextField({ label, hideLabel = false, ...props }: Props) {
  const colors = useColors();
  return (
    <View style={{ gap: spacing.xs, flexGrow: 1, flexShrink: 1 }}>
      {hideLabel ? null : (
        <ThemedText variant="footnote" style={{ paddingHorizontal: spacing.md }}>
          {label}
        </ThemedText>
      )}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.secondaryLabel}
        style={[
          type.body,
          {
            minHeight: minTouchSize,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            backgroundColor: colors.groupedRow,
            color: colors.label,
          },
        ]}
        {...props}
      />
    </View>
  );
}
