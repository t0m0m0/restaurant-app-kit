import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { colors } from '@/theme';

// SF Symbols(iOS)と Material Symbols(Android、Web)の対応
const ICONS = {
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  location: { ios: 'location.fill', android: 'my_location', web: 'my_location' },
  external: { ios: 'arrow.up.right.square', android: 'open_in_new', web: 'open_in_new' },
} as const;

export type IconName = keyof typeof ICONS;

/** 飾りのアイコン。意味はとなりの文字で伝えるので、スクリーンリーダーには読ませない */
export function Icon({
  name,
  size = 17,
  color = colors.secondaryLabel,
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
}) {
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    />
  );
}
