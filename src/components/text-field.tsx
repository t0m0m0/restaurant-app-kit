// 文字を入力する欄。入力欄は React Native Paper の TextInput(outlined)。
// ラベルは長いもの(「キーワード(店名、住所、駅名など…)」)があり、枠の上に浮かせると切れるので、
// 見出しとして上に出し、スクリーンリーダーにも同じ名前で読ませる
import { View } from 'react-native';
import { TextInput, type TextInputProps } from 'react-native-paper';

import { minTouchSize, radius, spacing, type } from '@/theme';

import { ThemedText } from './themed-text';

type Props = Omit<TextInputProps, 'style' | 'label' | 'mode' | 'placeholderTextColor'> & {
  label: string;
  /** ラベルを画面に出さず、読み上げだけにする(行の中に置くとき) */
  hideLabel?: boolean;
};

export function TextField({ label, hideLabel = false, ...props }: Props) {
  return (
    <View style={{ gap: spacing.xs, flexGrow: 1, flexShrink: 1 }}>
      {hideLabel ? null : (
        <ThemedText variant="footnote" style={{ paddingHorizontal: spacing.md }}>
          {label}
        </ThemedText>
      )}
      <TextInput
        mode="outlined"
        accessibilityLabel={label}
        outlineStyle={{ borderRadius: radius.sm }}
        // 文字が大きいときに欄が伸びるよう、高さは最小だけ決める
        style={[type.body, { minHeight: minTouchSize + spacing.sm }]}
        {...props}
      />
    </View>
  );
}
