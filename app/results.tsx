// 検索結果の一覧。サーバーから取った店を、端末で予算の上限によって絞って表示する。
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HotpepperCredit, PhotoCredit } from '@/components/credits';
import { Button, StateMessage, Text } from '@/components/ui';
import { fetchSearch, type SearchQuery } from '@/client/api';
import { rememberShops, SHOP_DATA_TTL_MS } from '@/client/shop-store';
import { budgetLabel, filterByBudget } from '@/lib/budget';
import type { SearchRadius, Shop } from '@/lib/types';
import { minTouchSize, radius, space, useTheme } from '@/theme';

type Params = {
  mode?: string;
  lat?: string;
  lng?: string;
  radius?: string;
  largeArea?: string;
  middleArea?: string;
  smallArea?: string;
  maxBudget?: string;
};

function toQuery(params: Params): SearchQuery | null {
  if (params.mode === 'location' && params.lat && params.lng) {
    return { mode: 'location', lat: Number(params.lat), lng: Number(params.lng), radius: Number(params.radius ?? 1000) as SearchRadius };
  }
  if (params.mode === 'area' && params.largeArea) {
    return { mode: 'area', largeArea: params.largeArea, middleArea: params.middleArea, smallArea: params.smallArea };
  }
  return null;
}

function ShopRow({ shop }: { shop: Shop }) {
  const { colors } = useTheme();
  const budget = budgetLabel(shop);
  const summary = [shop.genre.name, budget, shop.access].filter(Boolean).join('、');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${shop.name}、${summary}`}
      accessibilityHint="店舗の詳細を開きます"
      onPress={() => router.push({ pathname: '/shop/[id]', params: { id: shop.id } })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: space.md,
        padding: space.lg,
        minHeight: minTouchSize,
        backgroundColor: pressed ? colors.surfacePressed : colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      })}
    >
      {shop.photo.m ? (
        <Image
          source={{ uri: shop.photo.m }}
          // 店の写真はディスクに残さない(店舗データの永続保存の禁止)
          cachePolicy="memory"
          style={{ width: 72, height: 72, borderRadius: radius.sm, backgroundColor: colors.surface }}
          accessibilityIgnoresInvertColors
          accessible={false}
        />
      ) : null}
      <View style={{ flex: 1, gap: space.xs }}>
        <Text variant="headline">{shop.name}</Text>
        {shop.genre.name ? (
          <Text variant="footnote" tone="secondary">
            {shop.genre.name}
          </Text>
        ) : null}
        <Text variant="callout">{budget}</Text>
        {shop.access ? (
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {shop.access}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export default function ResultsScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<Params>();
  const query = useMemo(() => toQuery(params), [params]);
  const maxBudget = params.maxBudget ? Number(params.maxBudget) : null;

  const result = useQuery({
    queryKey: ['search', query],
    queryFn: ({ signal }) => fetchSearch(query!, signal),
    enabled: query !== null,
    // 開いたままでも、使ってよい時間が切れる前に取り直す
    refetchInterval: SHOP_DATA_TTL_MS / 2,
  });

  // 取り直しに失敗して時間が切れたデータは表示しない
  const expired = result.data !== undefined && Date.now() - result.dataUpdatedAt > SHOP_DATA_TTL_MS;

  const kept = useMemo(
    () => (result.data && !expired ? filterByBudget(result.data.shops, maxBudget).kept : []),
    [result.data, expired, maxBudget],
  );

  useEffect(() => {
    if (result.data) rememberShops(result.data.shops, result.dataUpdatedAt);
  }, [result.data, result.dataUpdatedAt]);

  if (query === null) {
    return <StateMessage title="検索条件が正しくありません" action={<Button label="検索画面に戻る" onPress={() => router.back()} />} />;
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      {result.isPending ? (
        <StateMessage title="検索しています" />
      ) : expired ? (
        <StateMessage
          title="検索結果の有効期限が切れました"
          message="お店の情報が古くなったため破棄しました。もう一度検索してください"
          action={<Button variant="secondary" label="もう一度検索する" onPress={() => result.refetch()} />}
        />
      ) : result.isError ? (
        <StateMessage
          title="検索できませんでした"
          message={result.error.message}
          action={<Button variant="secondary" label="もう一度検索する" onPress={() => result.refetch()} />}
        />
      ) : (
        <FlatList
          data={kept}
          keyExtractor={(shop) => shop.id}
          renderItem={({ item }) => <ShopRow shop={item} />}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: space.lg, paddingVertical: space.md }} accessibilityLiveRegion="polite">
              <Text variant="callout" tone="secondary">
                {`${kept.length}件を表示しています`}
              </Text>
            </View>
          }
          ListEmptyComponent={
            <StateMessage
              title="条件に合うお店が見つかりませんでした"
              message="範囲を広げるか、予算の上限を変えてお試しください"
            />
          }
          ListFooterComponent={
            <View style={{ paddingVertical: space.lg }}>
              {kept.some((shop) => shop.photo.m) ? <PhotoCredit /> : null}
              <HotpepperCredit />
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
