// 検索結果の店の行。影や面で囲まず、画面の地に直接置いて細い線で区切る。
// 写真を左に置き、右に店名、ジャンルと駅、予算と距離を並べる。強く見せるのは店名と、予算と距離の数字。
// 行の右に、アイコンだけの除外ボタンを置く
import { Pressable, View } from 'react-native';

import { ExcludeIconButton } from '@/components/exclude-icon-button';
import { ShopPhoto } from '@/components/shop-photo';
import { ThemedText } from '@/components/themed-text';
import { shopFacts, shopSubtitle } from '@/features/shop/format';
import { distanceToShop, type LatLng } from '@/lib/distance';
import type { Shop } from '@/lib/shop';
import { radius, spacing, useColors } from '@/theme';

/** 写真を店の顔として大きめに出す。行の高さは文字3〜4行ぶんに収まる */
export const THUMBNAIL = 96;

export function ShopRowView({
  shop,
  origin,
  onPress,
  onExclude,
}: {
  shop: Shop;
  /** 現在地で探したときの、検索に使った現在地。距離を出す(エリア検索では undefined) */
  origin?: LatLng;
  onPress: () => void;
  onExclude: () => void;
}) {
  const colors = useColors();
  const subtitle = shopSubtitle(shop);
  const meters = origin ? distanceToShop(origin, shop) : undefined;
  const facts = shopFacts(shop, meters);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background }}>
      <Pressable
        accessibilityRole="button"
        // 見えている文字をそのまま並べ、距離が直線であることを最後に足す
        accessibilityLabel={[
          shop.name,
          subtitle,
          facts,
          meters === undefined ? undefined : '距離は現在地からの直線',
        ]
          .filter(Boolean)
          .join('、')}
        accessibilityHint="店舗の詳細を開きます"
        accessibilityActions={[{ name: 'exclude', label: 'この店を除外' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'exclude') onExclude();
        }}
        onPress={onPress}
        style={({ pressed }) => ({
          flex: 1,
          minWidth: 0,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm + spacing.xs,
          paddingVertical: spacing.sm + spacing.xs,
          paddingLeft: spacing.md,
          backgroundColor: pressed ? colors.groupedRow : undefined,
        })}
      >
        <ShopPhoto
          uri={shop.photo?.medium ?? shop.photo?.small}
          width={THUMBNAIL}
          height={THUMBNAIL}
          borderRadius={radius.sm}
        />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <ThemedText variant="cardTitle">{shop.name}</ThemedText>
          {subtitle ? <ThemedText variant="footnote">{subtitle}</ThemedText> : null}
          <ThemedText variant="headline" style={{ fontVariant: ['tabular-nums'] }}>
            {facts}
          </ThemedText>
        </View>
      </Pressable>
      <ExcludeIconButton name={shop.name} onPress={onExclude} />
    </View>
  );
}
