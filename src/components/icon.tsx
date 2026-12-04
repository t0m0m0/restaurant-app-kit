import { SymbolView } from 'expo-symbols';
import { Platform, useWindowDimensions, type ColorValue } from 'react-native';

import { useColors } from '@/theme';

// SF Symbols(iOS)と Material Symbols(Android、Web)の対応
const ICONS = {
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  chevronDown: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  chevronUp: { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  location: { ios: 'location.fill', android: 'my_location', web: 'my_location' },
  external: { ios: 'arrow.up.right.square', android: 'open_in_new', web: 'open_in_new' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  hide: { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
} as const;

export type IconName = keyof typeof ICONS;

/** 飾りのアイコン。意味はとなりの文字で伝えるので、スクリーンリーダーには読ませない */
export function Icon({
  name,
  size = 17,
  color,
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
}) {
  const colors = useColors();
  // Android の SymbolView は記号を文字として描くので、端末の文字サイズで記号だけが大きくなり、
  // 大きさ size の枠からはみ出して欠ける。枠も同じ倍率で広げる
  const { fontScale } = useWindowDimensions();
  const box = Platform.OS === 'android' ? size * fontScale : size;
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color ?? colors.secondaryLabel}
      style={{ width: box, height: box }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    />
  );
}
