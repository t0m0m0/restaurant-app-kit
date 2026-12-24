// 一覧の行の右に置く、アイコンだけの「除外」ボタン。
// 行ごとに同じ文字が並ぶと店名より目立つので、文字は出さず、読み上げの名前で「<店名>を除外」と伝える
import { Pressable } from 'react-native';

import { spacing, useColors } from '@/theme';

import { Icon } from './icon';

export function ExcludeIconButton({ name, onPress }: { name: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}を除外`}
      accessibilityHint="この店を検索結果に出さないようにします"
      onPress={onPress}
      style={({ pressed }) => ({
        width: 64,
        minHeight: 72,
        marginVertical: spacing.sm,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.excludeContainer : undefined,
      })}
    >
      <Icon name="hide" size={22} />
    </Pressable>
  );
}
