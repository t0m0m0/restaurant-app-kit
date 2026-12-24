// 文字を入力する欄。入力欄は React Native Paper の TextInput(outlined)。
// ラベルは長いもの(「キーワード(店名、住所、駅名など…)」)があり、枠の上に浮かせると切れるので、
// 見出しとして上に出し、スクリーンリーダーにも同じ名前で読ませる
import { useWindowDimensions, View } from 'react-native';
import { TextInput, type TextInputProps } from 'react-native-paper';

import { palette, radius, spacing, type } from '@/theme';

import { ThemedText } from './themed-text';

type Props = Omit<TextInputProps, 'style' | 'label' | 'mode' | 'placeholderTextColor'> & {
  label: string;
  /** ラベルを画面に出さず、読み上げだけにする(行の中に置くとき) */
  hideLabel?: boolean;
};

const FIELD_HEIGHT = 48;

export function TextField({ label, hideLabel = false, ...props }: Props) {
  const { fontScale } = useWindowDimensions();
  // Paper は中の入力の高さを固定するので、文字の大きさの設定に合わせて欄の高さを決める
  // (style の minHeight は外の枠にしか効かず、文字が大きいと欄の中で切れる)
  const height = props.multiline
    ? undefined
    : Math.max(FIELD_HEIGHT, Math.ceil(type.body.lineHeight * fontScale) + spacing.sm * 3);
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
        outlineStyle={{ borderRadius: radius.md }}
        style={[type.body, { backgroundColor: palette.background }, height === undefined ? { minHeight: FIELD_HEIGHT } : { height }]}
        {...props}
      />
    </View>
  );
}
