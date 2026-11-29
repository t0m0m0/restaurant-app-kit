// 店舗の詳細。店名や説明文はAPIの値をそのまま表示する。
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HotpepperCredit, PhotoCredit } from '@/components/credits';
import { Button, StateMessage, Text } from '@/components/ui';
import { useStoredShop } from '@/client/shop-store';
import { budgetLabel } from '@/lib/budget';
import { buildShopLink, type AffiliateConfig } from '@/lib/links';
import { radius, space, useTheme } from '@/theme';

// フェーズ4で config+api.ts から取るまでは、アフィリエイトはオフ
const AFFILIATE_OFF: AffiliateConfig = { enabled: false, linkFormat: null, affiliateId: null, disclosure: null };

function Field({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <View style={{ gap: space.xs }} accessible accessibilityLabel={`${label}、${value}`}>
      <Text variant="footnote" tone="secondary">
        {label}
      </Text>
      <Text>{value}</Text>
    </View>
  );
}

export default function ShopScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const shop = useStoredShop(id);

  if (!shop) {
    return (
      <StateMessage
        title="店舗の情報がありません"
        message="時間がたったため、店舗の情報を破棄しました。もう一度検索してください"
        action={<Button label="戻る" onPress={() => router.back()} />}
      />
    );
  }

  const link = buildShopLink(shop, AFFILIATE_OFF);
  const budget = budgetLabel(shop) + (shop.budget.average ? `(平均 ${shop.budget.average})` : '');

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: shop.name }} />
      <ScrollView contentContainerStyle={{ paddingBottom: space.xl }}>
        {shop.photo.l ? (
          <>
            <Image
              source={{ uri: shop.photo.l }}
              // 店の写真はディスクに残さない(店舗データの永続保存の禁止)
              cachePolicy="memory"
              style={{ width: '100%', aspectRatio: 4 / 3, backgroundColor: colors.surface }}
              contentFit="cover"
              accessibilityIgnoresInvertColors
              accessibilityLabel={`${shop.name}の写真`}
            />
            <View style={{ paddingTop: space.sm }}>
              <PhotoCredit />
            </View>
          </>
        ) : null}

        <View style={{ padding: space.lg, gap: space.lg }}>
          <View style={{ gap: space.xs }}>
            {shop.genre.name ? (
              <Text variant="footnote" tone="secondary">
                {shop.genre.name}
              </Text>
            ) : null}
            <Text variant="title" accessibilityRole="header">
              {shop.name}
            </Text>
            {shop.genre.catch ? <Text tone="secondary">{shop.genre.catch}</Text> : null}
          </View>

          {shop.catch ? <Text>{shop.catch}</Text> : null}

          <View style={{ gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface }}>
            <Field label="予算" value={budget} />
            <Field label="予算のメモ" value={shop.budgetMemo} />
            <Field label="アクセス" value={shop.access} />
            <Field label="住所" value={shop.address} />
            <Field label="営業時間" value={shop.open} />
            <Field label="定休日" value={shop.close} />
          </View>

          <Button
            label="ホットペッパーで予約する"
            accessibilityHint="ホットペッパーグルメの店舗ページを開きます"
            disabled={!link}
            onPress={() => WebBrowser.openBrowserAsync(link)}
          />
        </View>

        <HotpepperCredit />
      </ScrollView>
    </SafeAreaView>
  );
}
