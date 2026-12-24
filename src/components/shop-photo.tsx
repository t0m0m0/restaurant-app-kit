// 店の写真。写真がない店は、薄い面に絵だけを置く
import { Image } from 'expo-image';
import { View, type DimensionValue } from 'react-native';

import { useColors } from '@/theme';

import { Icon } from './icon';

export function ShopPhoto({
  uri,
  width,
  height,
  borderRadius = 0,
  accessibilityLabel,
}: {
  uri?: string;
  width: DimensionValue;
  height: DimensionValue;
  borderRadius?: number;
  /** 省くと飾りとして扱い、読み上げない(店名がとなりにあるとき) */
  accessibilityLabel?: string;
}) {
  const colors = useColors();
  return (
    <View
      // 名前がないときは飾り。Web の img にも代わりの文を求めないよう、まとめて読み上げから外す
      aria-hidden={accessibilityLabel === undefined}
      style={{
        width,
        height,
        borderRadius,
        borderCurve: 'continuous',
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.placeholder,
      }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          // 店の写真を端末に保存しない(メモリにだけ持つ)
          cachePolicy="memory"
          accessible={accessibilityLabel !== undefined}
          accessibilityLabel={accessibilityLabel}
        />
      ) : (
        <Icon name="photo" size={28} color={colors.placeholderIcon} />
      )}
    </View>
  );
}
