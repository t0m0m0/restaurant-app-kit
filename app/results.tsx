// 検索結果の一覧。予算の上限で絞った店を出す
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, useWindowDimensions, View } from 'react-native';

import { CreditFooter } from '@/components/hotpepper-credit';
import { Icon } from '@/components/icon';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { errorMessage } from '@/features/search/api';
import { formatBudgetLimit } from '@/features/search/format';
import { useShopSearch, type SearchPlace } from '@/features/search/queries';
import { budgetLabel, shopSubtitle } from '@/features/shop/format';
import { filterByBudget } from '@/lib/budget';
import type { Shop } from '@/lib/shop';
import { minTouchSize, radius, spacing, stackBelowWidth, useColors } from '@/theme';

type Params = {
  lat?: string;
  lng?: string;
  range?: string;
  middle_area?: string;
  small_area?: string;
  label?: string;
  budget?: string;
};

function placeOf(params: Params): SearchPlace | undefined {
  if (params.lat && params.lng) {
    return {
      kind: 'current',
      lat: Number(params.lat),
      lng: Number(params.lng),
      range: Number(params.range) || 1000,
    };
  }
  if (params.middle_area) {
    return { kind: 'area', middleArea: params.middle_area, smallArea: params.small_area };
  }
  return undefined;
}

const THUMBNAIL = 64;
// 文字の幅で見た画面幅が stackBelowWidth より狭いと、写真を文字の上に置く(文字サイズを大きくしたとき)

function ShopRow({ shop, onPress }: { shop: Shop; onPress: () => void }) {
  const subtitle = shopSubtitle(shop);
  const budget = budgetLabel(shop);
  const photo = shop.photo?.medium ?? shop.photo?.small;
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < stackBelowWidth;
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="店舗の詳細を開きます"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: minTouchSize,
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'flex-start' : 'center',
        gap: stacked ? spacing.sm : spacing.md,
        paddingVertical: spacing.sm + spacing.xs,
        paddingHorizontal: spacing.md,
        backgroundColor: pressed ? colors.placeholder : colors.groupedRow,
      })}
    >
      <View
        style={{
          width: THUMBNAIL,
          height: THUMBNAIL,
          borderRadius: radius.sm,
          borderCurve: 'continuous',
          overflow: 'hidden',
          backgroundColor: colors.placeholder,
        }}
      >
        {photo ? (
          <Image
            source={{ uri: photo }}
            style={{ width: THUMBNAIL, height: THUMBNAIL }}
            contentFit="cover"
            // 店の写真を端末に保存しない(メモリにだけ持つ)
            cachePolicy="memory"
            accessible={false}
          />
        ) : null}
      </View>
      <View style={{ flex: stacked ? undefined : 1, alignSelf: 'stretch', gap: spacing.xs }}>
        <ThemedText variant="headline">{shop.name}</ThemedText>
        {subtitle ? <ThemedText variant="subhead">{subtitle}</ThemedText> : null}
        <ThemedText variant="subhead">{budget}</ThemedText>
      </View>
      {stacked ? null : <Icon name="chevron" />}
    </Pressable>
  );
}

export default function ResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Params>();
  const colors = useColors();
  const { width, fontScale } = useWindowDimensions();
  const separatorInset =
    width / fontScale < stackBelowWidth ? spacing.md : spacing.md + THUMBNAIL + spacing.md;
  // クエリキーは中身で比べられるので、毎回作り直してよい
  const place = placeOf(params);
  const budgetLimit = params.budget ? Number(params.budget) : null;
  const { data, error, isLoading, isRefetching, refetch } = useShopSearch(place);

  const filtered = useMemo(
    () => (data ? filterByBudget(data.shops, budgetLimit) : undefined),
    [data, budgetLimit],
  );

  const header = <Stack.Screen options={{ title: params.label ?? '検索結果' }} />;

  if (!place) {
    return (
      <>
        {header}
        <MessageState
          title="検索条件がありません"
          actionTitle="検索画面に戻る"
          onAction={() => router.dismissTo('/')}
        />
      </>
    );
  }

  if (data === undefined || filtered === undefined) {
    return (
      <>
        {header}
        {error ? (
          <MessageState
            title="店舗を読み込めませんでした"
            message={errorMessage(error)}
            actionTitle="再読み込み"
            onAction={() => refetch()}
          />
        ) : isLoading ? (
          <LoadingState label="お店を探しています" />
        ) : (
          <MessageState title="検索条件がありません" />
        )}
      </>
    );
  }

  const { kept, removed } = filtered;
  const hasPhoto = kept.some((s) => s.photo?.medium ?? s.photo?.small);

  return (
    <>
      {header}
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        data={kept}
        keyExtractor={(shop) => shop.id}
        renderItem={({ item }) => (
          <ShopRow
            shop={item}
            onPress={() => router.push({ pathname: '/shop/[id]', params: { id: item.id } })}
          />
        )}
        ItemSeparatorComponent={() => (
          <View style={{ backgroundColor: colors.groupedRow }}>
            <View
              style={{
                height: 1,
                marginLeft: separatorInset,
                backgroundColor: colors.separator,
              }}
            />
          </View>
        )}
        ListHeaderComponent={
          <View style={{ padding: spacing.md, gap: spacing.xs }} accessibilityLiveRegion="polite">
            <ThemedText variant="subhead" selectable style={{ fontVariant: ['tabular-nums'] }}>
              {`${kept.length}件を表示しています(全${data.resultsAvailable.toLocaleString('ja-JP')}件のうち先頭${data.resultsReturned}件から)`}
            </ThemedText>
            {budgetLimit !== null ? (
              <ThemedText variant="subhead" style={{ fontVariant: ['tabular-nums'] }}>
                {`予算の上限 ${formatBudgetLimit(budgetLimit)} を超える${removed.length}件は表示していません`}
              </ThemedText>
            ) : null}
            <CreditFooter withPhotoCredit={hasPhoto} />
          </View>
        }
        ListEmptyComponent={
          <MessageState
            title="条件に合うお店がありません"
            message={
              removed.length > 0
                ? '予算の上限を上げると見つかるかもしれません。'
                : '範囲を広げるか、別のエリアで探してください。'
            }
            actionTitle="条件を変える"
            onAction={() => router.back()}
          />
        }
        refreshing={isRefetching}
        onRefresh={() => refetch()}
      />
    </>
  );
}
