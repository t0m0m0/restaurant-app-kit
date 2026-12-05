// 検索結果の一覧。予算の上限で絞り、除外ルールを当てた店を出す。
// 店を左にスワイプすると除外する(スワイプできない人は詳細画面のボタンか、読み上げのアクションで同じ操作ができる)
// Web は行の右の「除外」ボタンで除外する
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { LinearTransition, ReduceMotion } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { NavigationRow, Section } from '@/components/grouped-list';
import { CreditFooter } from '@/components/hotpepper-credit';
import { Icon } from '@/components/icon';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { UndoBar } from '@/components/undo-bar';
import { useAnnounceChainCheck } from '@/features/chain/use-announce-chain-check';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import { errorMessage } from '@/features/search/api';
import { formatBudgetLimit } from '@/features/search/format';
import {
  searchParamsForRoute,
  useFilteredSearch,
  type SearchRouteParams,
} from '@/features/search/use-filtered-search';
import { budgetLabel, shopSubtitle } from '@/features/shop/format';
import { createShopIdRule } from '@/lib/exclusion';
import { countFilters } from '@/lib/search-conditions';
import type { Shop } from '@/lib/shop';
import {
  minTouchSize,
  radius,
  readableContent,
  spacing,
  stackBelowWidth,
  useColors,
  useScrollBottomInset,
} from '@/theme';

const THUMBNAIL = 64;
// 文字の幅で見た画面幅が stackBelowWidth より狭いと、写真を文字の上に置く(文字サイズを大きくしたとき)

// 除外した店が抜けたあと、下の行が詰まる動き。動きを減らす設定では動かさない
const reflow = LinearTransition.duration(200).reduceMotion(ReduceMotion.System);

function ExcludeAction() {
  const colors = useColors();
  return (
    <View
      style={{
        width: 112,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        backgroundColor: colors.error,
      }}
      // 読み上げでは行のアクション(この店を除外)で同じ操作をする
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Icon name="hide" color={colors.onTint} />
      <ThemedText variant="headline" style={{ color: colors.onTint }} maxFontSizeMultiplier={1.4}>
        除外
      </ThemedText>
    </View>
  );
}

function ShopRowContent({
  shop,
  onPress,
  onExclude,
}: {
  shop: Shop;
  onPress: () => void;
  onExclude: () => void;
}) {
  const subtitle = shopSubtitle(shop);
  const budget = budgetLabel(shop);
  const photo = shop.photo?.medium ?? shop.photo?.small;
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < stackBelowWidth;
  const colors = useColors();
  const row = (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="店舗の詳細を開きます"
      accessibilityActions={[{ name: 'exclude', label: 'この店を除外' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'exclude') onExclude();
      }}
      onPress={onPress}
      style={({ pressed }) => ({
        // Web は右の「除外」ボタンと横に並べるので、残りの幅を取る
        flex: process.env.EXPO_OS === 'web' ? 1 : undefined,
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

  // Web はマウスで左にスワイプしにくいので、行の右に「除外」ボタンを置く(デザイン案の Web の一覧)。
  // 詳細を開くボタンの中にボタンを入れると、入れ子のボタンになって読み上げで操作できないので横に並べる
  if (process.env.EXPO_OS === 'web') {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.groupedRow,
        }}
      >
        {row}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${shop.name}を除外`}
          accessibilityHint="この店を検索結果に出さないようにします"
          onPress={onExclude}
          style={({ pressed }) => ({
            minWidth: minTouchSize,
            minHeight: minTouchSize,
            alignSelf: 'stretch',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            paddingHorizontal: spacing.sm,
            backgroundColor: pressed ? colors.placeholder : colors.groupedRow,
          })}
        >
          <Icon name="hide" color={colors.tint} />
          <ThemedText variant="footnote" style={{ color: colors.tint }}>
            除外
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <Swipeable
      renderRightActions={() => <ExcludeAction />}
      rightThreshold={56}
      overshootRight={false}
      friction={1.5}
      onSwipeableOpen={onExclude}
    >
      {row}
    </Swipeable>
  );
}

// 1店ごとの角丸カード。行どうしは余白で分け、区切り線は使わない
function ShopCard(props: { shop: Shop; onPress: () => void; onExclude: () => void }) {
  const colors = useColors();
  return (
    <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2 }}>
      <View
        style={{
          borderRadius: radius.md,
          borderCurve: 'continuous',
          overflow: 'hidden',
          backgroundColor: colors.groupedRow,
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.12)',
        }}
      >
        <ShopRowContent {...props} />
      </View>
    </View>
  );
}

export default function ResultsScreen() {
  const bottomInset = useScrollBottomInset();
  const router = useRouter();
  const params = useLocalSearchParams<SearchRouteParams>();
  const colors = useColors();
  const { rules, addRule, removeRule, setEnabled } = useExclusionRules();
  // 取り消すときに、作ったルールは消し、前からあったルールはオフに戻す
  const [undo, setUndo] = useState<{ ruleId: string; name: string; created: boolean } | null>(null);

  const {
    query,
    place,
    budgetLimit,
    filters,
    rulesLoaded,
    checkingChains,
    fetchedCount,
    resultsAvailable,
    filtered,
    breakdown,
  } = useFilteredSearch(params);
  useAnnounceChainCheck(checkingChains, breakdown.total);
  const {
    data,
    error,
    isLoading,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = query;

  const routeParams = searchParamsForRoute(params);

  function exclude(shop: Shop) {
    const existing = rules.find((r) => r.type === 'shop_id' && r.value === shop.id);
    if (existing) {
      setEnabled(existing.id, true);
      setUndo({ ruleId: existing.id, name: shop.name, created: false });
      return;
    }
    const rule = createShopIdRule(newRuleId(), shop);
    addRule(rule);
    setUndo({ ruleId: rule.id, name: shop.name, created: true });
  }

  /** 除外の内訳を開く。0件になったときも、どのルールで外れたかを見て、その場でオフにできる */
  function openBreakdown() {
    router.push({ pathname: '/exclusions', params: routeParams });
  }

  function loadMore() {
    if (hasNextPage && !isFetchingNextPage && !error) fetchNextPage();
  }

  const header = (
    <Stack.Screen
      // 除外ルールへの入口は一覧の上に置く。ヘッダーに置くと、文字が大きいときに題名が切れる
      options={{ title: params.label ?? '検索結果' }}
    />
  );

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

  if (data === undefined) {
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
        ) : isLoading || !rulesLoaded ? (
          <LoadingState label="お店を探しています" />
        ) : (
          <MessageState title="検索条件がありません" />
        )}
      </>
    );
  }

  const { kept, budgetRemoved } = filtered;
  const hasPhoto = kept.some((s) => s.photo?.medium ?? s.photo?.small);

  const footer = (
    <View style={{ padding: spacing.md, gap: spacing.md, alignItems: 'stretch' }}>
      {isFetchingNextPage ? (
        <View style={{ alignItems: 'center', gap: spacing.sm }} accessibilityLiveRegion="polite">
          <ActivityIndicator
            color={colors.secondaryLabel}
            accessibilityLabel="続きを読み込んでいます"
          />
          <ThemedText variant="subhead">続きを読み込んでいます</ThemedText>
        </View>
      ) : error ? (
        <View style={{ gap: spacing.sm }} accessibilityLiveRegion="polite">
          <ThemedText selectable style={{ color: colors.error, textAlign: 'center' }}>
            {`続きを読み込めませんでした。${errorMessage(error)}`}
          </ThemedText>
          <Button title="もう一度読み込む" variant="secondary" onPress={() => fetchNextPage()} />
        </View>
      ) : hasNextPage ? (
        // スクロールの末尾で自動で読むが、読み上げで操作する人のためにボタンも置く
        kept.length > 0 ? (
          <Button title="続きを読み込む" variant="secondary" onPress={() => fetchNextPage()} />
        ) : null
      ) : kept.length > 0 ? (
        <ThemedText variant="subhead" style={{ textAlign: 'center' }}>
          条件に合うお店をすべて読み込みました
        </ThemedText>
      ) : null}
    </View>
  );

  return (
    <>
      {header}
      <Animated.FlatList
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readableContent, paddingBottom: (undo ? 120 : 0) + bottomInset }}
        data={kept}
        keyExtractor={(shop) => shop.id}
        itemLayoutAnimation={reflow}
        renderItem={({ item }) => (
          <ShopCard
            shop={item}
            onPress={() => router.push({ pathname: '/shop/[id]', params: { id: item.id } })}
            onExclude={() => exclude(item)}
          />
        )}
        ListHeaderComponent={
          <View style={{ padding: spacing.md, gap: spacing.sm }} accessibilityLiveRegion="polite">
            <ThemedText variant="subhead" selectable style={{ fontVariant: ['tabular-nums'] }}>
              {`${kept.length}件を表示しています(全${resultsAvailable.toLocaleString('ja-JP')}件のうち${fetchedCount.toLocaleString('ja-JP')}件を読み込み)`}
            </ThemedText>
            {countFilters(filters) > 0 ? (
              <ThemedText variant="subhead" style={{ fontVariant: ['tabular-nums'] }}>
                {`絞り込み ${countFilters(filters)}件を指定しています`}
              </ThemedText>
            ) : null}
            {budgetLimit !== null ? (
              <ThemedText variant="subhead" style={{ fontVariant: ['tabular-nums'] }}>
                {`予算の上限 ${formatBudgetLimit(budgetLimit)} を超える${budgetRemoved.length}件は表示していません`}
              </ThemedText>
            ) : null}
            <Section>
              {breakdown.total > 0 ? (
                <NavigationRow
                  label={`${breakdown.total}件を除外しました`}
                  value="内訳"
                  accessibilityHint="除外の内訳を開きます"
                  onPress={openBreakdown}
                />
              ) : null}
              <NavigationRow
                label="除外ルール"
                accessibilityHint="除外ルールの管理画面を開きます"
                onPress={() => router.push('/rules')}
              />
            </Section>
            {checkingChains ? (
              <ThemedText variant="footnote" accessibilityLiveRegion="polite">
                チェーン店かどうかを確かめています。わかった店から外します。
              </ThemedText>
            ) : null}
            {process.env.EXPO_OS === 'web' ? null : (
              <ThemedText variant="footnote">店を左にスワイプすると除外できます。</ThemedText>
            )}
            <CreditFooter withPhotoCredit={hasPhoto} />
          </View>
        }
        ListFooterComponent={footer}
        ListEmptyComponent={
          <MessageState
            title="条件に合うお店がありません"
            message={
              hasNextPage
                ? 'ここまでに読み込んだお店はすべて外れました。続きを読み込むと見つかるかもしれません。'
                : breakdown.total > 0
                  ? '除外ルールをオフにすると見つかるかもしれません。'
                  : budgetRemoved.length > 0
                    ? '予算の上限を上げると見つかるかもしれません。'
                    : '範囲を広げるか、別のエリアで探してください。'
            }
            actionTitle={
              hasNextPage
                ? '続きを読み込む'
                : breakdown.total > 0
                  ? '除外の内訳を見る'
                  : '条件を変える'
            }
            onAction={
              hasNextPage
                ? () => fetchNextPage()
                : breakdown.total > 0
                  ? openBreakdown
                  : () => router.back()
            }
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshing={isRefetching && !isFetchingNextPage}
        onRefresh={() => refetch()}
      />
      {undo ? (
        <UndoBar
          message={`「${undo.name}」を除外しました`}
          onUndo={() => {
            if (undo.created) removeRule(undo.ruleId);
            else setEnabled(undo.ruleId, false);
            setUndo(null);
          }}
          onClose={() => setUndo(null)}
        />
      ) : null}
    </>
  );
}
