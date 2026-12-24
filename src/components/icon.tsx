// 飾りのアイコン。Material Design Icons を、iOS、Android、Web で使う
import { useWindowDimensions, View, type ColorValue } from 'react-native';
import { Icon as PaperIcon } from 'react-native-paper';

import { useColors } from '@/theme';

const ICONS = {
  chevron: 'chevron-right',
  chevronDown: 'chevron-down',
  chevronUp: 'chevron-up',
  check: 'check',
  location: 'crosshairs-gps',
  external: 'open-in-new',
  close: 'close',
  hide: 'eye-off-outline',
  trash: 'delete-outline',
  plus: 'plus',
  minus: 'minus',
  info: 'information-outline',
  back: 'arrow-left',
  photo: 'image-outline',
} as const;

export type IconName = keyof typeof ICONS;

/** 意味はとなりの文字で伝えるので、スクリーンリーダーには読ませない */
export function Icon({
  name,
  size = 20,
  color,
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
}) {
  const colors = useColors();
  // 端末の文字サイズに合わせて、アイコンも同じ倍率で大きくする(文字だけ大きくなって釣り合わなくなるのを防ぐ)
  const { fontScale } = useWindowDimensions();
  const scaled = Math.round(size * Math.min(fontScale, 2));
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
      <PaperIcon source={ICONS[name]} size={scaled} color={String(color ?? colors.secondaryLabel)} />
    </View>
  );
}
