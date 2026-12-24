// この検索で除外した店の行。店名と、当たった理由を出す。押すと店舗詳細を開く。
// 辞書で除外した店には、そのブランドを「表示する」と訂正するボタンを右に置く
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { minTouchSize, spacing, useColors } from '@/theme';

export function ExcludedShopRow({
  name,
  reasons,
  brand,
  onPress,
  onShowBrand,
}: {
  name: string;
  /** 当たったルールの言い方。複数に当たった店は、すべて並べる */
  reasons: readonly string[];
  /** 辞書で除外した店の、ブランドの名前。なければ「表示する」は出さない */
  brand?: string;
  onPress: () => void;
  onShowBrand?: (brand: string) => void;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="店舗の詳細を開きます"
        onPress={onPress}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: 64,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingLeft: spacing.md,
          paddingRight: brand ? spacing.sm : spacing.md,
          paddingVertical: spacing.sm,
          backgroundColor: pressed ? colors.placeholder : undefined,
        })}
      >
        <View style={{ flex: 1 }}>
          <ThemedText>{name}</ThemedText>
          <ThemedText variant="footnote">{reasons.join('、')}</ThemedText>
        </View>
        {brand ? null : <Icon name="chevron" />}
      </Pressable>
      {brand && onShowBrand ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`ブランド「${brand}」を検索結果に表示する`}
          accessibilityHint="このブランドの店を、チェーン店として除外しないようにします"
          onPress={() => onShowBrand(brand)}
          style={({ pressed }) => ({
            minWidth: minTouchSize,
            minHeight: minTouchSize,
            justifyContent: 'center',
            paddingHorizontal: spacing.md,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <ThemedText
            variant="subhead"
            style={{ color: colors.exclude, fontWeight: '700', textDecorationLine: 'underline' }}
          >
            表示する
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}
