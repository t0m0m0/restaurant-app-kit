// 除外の内訳で、ルールに当たった店の行。内訳の画面(ルールごとに先頭の数件)と、ルールごとの全件の画面で使う。
// チェーン店のルールで外れた店には判定の理由と、ブランドを「検索結果に表示する」と訂正するボタンを出す
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useChainVerdicts } from '@/features/chain/chain-context';
import { chainReason } from '@/features/exclusion/format';
import { extractBrand, judgeShop } from '@/lib/chain';
import type { ExclusionRule } from '@/lib/exclusion';
import type { Shop } from '@/lib/shop';
import { minTouchSize, radius, spacing, useColors } from '@/theme';

/** 内訳の画面に、ルールごとに出す店の数。これより多いときはルールごとの画面で全件を見る */
export const EXCLUDED_SHOP_PREVIEW_COUNT = 5;

/** 内訳に出すルールの順。チェーン店のルールを先頭にし、ほかは元の順のまま */
export function chainRuleFirst<T extends { rule: ExclusionRule }>(items: T[]): T[] {
  return [
    ...items.filter((x) => x.rule.type === 'chain'),
    ...items.filter((x) => x.rule.type !== 'chain'),
  ];
}

/** 店の行。押すと店舗詳細を開く。チェーン店のルールなら、理由と訂正のボタンも出す */
export function ExcludedShopRow({
  shop,
  rule,
  onCorrect,
}: {
  shop: Shop;
  rule: ExclusionRule;
  onCorrect: (brand: string) => void;
}) {
  const router = useRouter();
  const colors = useColors();
  const { knowledge } = useChainVerdicts();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="店舗の詳細を開きます"
        onPress={() => router.push({ pathname: '/shop/[id]', params: { id: shop.id } })}
        style={({ pressed }) => ({
          minHeight: minTouchSize,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          backgroundColor: pressed ? colors.placeholder : undefined,
        })}
      >
        <View style={{ flex: 1, gap: spacing.xs }}>
          <ThemedText>{shop.name}</ThemedText>
          {rule.type === 'chain' ? (
            <ThemedText variant="subhead">{chainReason(judgeShop(shop, knowledge))}</ThemedText>
          ) : null}
        </View>
        <Icon name="chevron" />
      </Pressable>
      {rule.type === 'chain' ? (
        <CorrectChainButton brand={extractBrand(shop.name)} onPress={onCorrect} />
      ) : null}
    </>
  );
}

/**
 * ブランドを「検索結果に表示する」と訂正するボタン。店の行のすぐ下に置く。
 * 店の行(押すと詳細を開く)と見分けられるように、朱の枠線とアイコンを付けたボタンの形にする
 */
function CorrectChainButton({ brand, onPress }: { brand: string; onPress: (brand: string) => void }) {
  const colors = useColors();
  return (
    <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.sm }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`「${brand}」は検索結果に表示する`}
        accessibilityHint="このブランドの店を、チェーン店として除外しないようにします"
        onPress={() => onPress(brand)}
        style={({ pressed }) => ({
          alignSelf: 'flex-start',
          maxWidth: '100%',
          minHeight: minTouchSize,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs,
          paddingVertical: spacing.xs,
          paddingHorizontal: spacing.md,
          borderWidth: 1.5,
          borderColor: colors.tint,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          backgroundColor: pressed ? colors.placeholder : colors.groupedRow,
        })}
      >
        <Icon name="check" color={colors.tint} />
        <ThemedText variant="subhead" style={{ flexShrink: 1, color: colors.tint, fontWeight: '600' }}>
          {`「${brand}」は検索結果に表示する`}
        </ThemedText>
      </Pressable>
    </View>
  );
}
