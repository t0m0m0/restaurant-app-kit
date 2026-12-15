// 検索結果の一覧。予算の上限で絞り、除外ルールを当てた店を出す。
// 店を左にスワイプすると除外する(スワイプできない人は詳細画面のボタンか、読み上げのアクションで同じ操作ができる)
// Web は行の右の「除外」ボタンで除外する
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';
import { Button as PaperButton } from 'react-native-paper';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { LinearTransition, ReduceMotion } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { NavigationRow, Section } from '@/components/grouped-list';
import { CreditFooter } from '@/components/hotpepper-credit';
import { Icon } from '@/components/icon';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { UndoBar } from '@/components/undo-bar';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import { errorMessage } from '@/features/search/api';
import { formatBudgetLimit } from '@/features/search/format';
import { useMasterNames } from '@/features/search/master-names';
import {
  searchParamsForRoute,
  useFilteredSearch,
  type SearchRouteParams,
} from '@/features/search/use-filtered-search';
import { budgetLabel, shopSubtitle } from '@/features/shop/format';
import { distanceToShop, formatDistance, type DistanceLabel, type LatLng } from '@/lib/distance';
import { summarizeConditions } from '@/lib/condition-summary';
import { createShopIdRule } from '@/lib/exclusion';
import type { Shop } from '@/lib/shop';
import { pageMetadata } from '@/lib/seo';
import {
  minTouchSize,
  palette,
  radius,
  readableContent,
  spacing,
  twoColumnMinWidth,
  useColors,
  useScrollBottomInset,
  wideReadableWidth,
} from '@/theme';

// 写真を店の顔として大きめに出す。行の高さは文字2〜3行ぶんに収まる
const THUMBNAIL = 88;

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
      // 読み上げではカードのアクション(この店を除外)で同じ操作をする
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

/**
 * 店の行。影付きのカードで囲まず、画面の地に直接置いて細い線で区切る。
 * 写真を左に置き、右に店名と情報を並べて、1画面で多くの店を見比べられるようにする。
 * 主役は店名と写真。予算は本文の色で並べ、朱(tint)は一覧の上の件数だけに使う
 */
function ShopCard({
  shop,
  origin,
  onPress,
  onExclude,
  wide = false,
}: {
  shop: Shop;
  /** 現在地で探したときの、検索に使った現在地。距離を出す(エリア検索では undefined) */
  origin?: LatLng;
  onPress: () => void;
  onExclude: () => void;
  /** 2列に並べるとき */
  wide?: boolean;
}) {
  const subtitle = shopSubtitle(shop);
  const budget = budgetLabel(shop);
  const meters = origin ? distanceToShop(origin, shop) : undefined;
  const distance: DistanceLabel | undefined = meters === undefined ? undefined : formatDistance(meters);
  const photo = shop.photo?.medium ?? shop.photo?.small;
  const colors = useColors();
  const web = process.env.EXPO_OS === 'web';
  return (
    // 2列のときは、列の間と画面の端の余白がどちらも spacing.md になるよう、片側を半分にする
    <View
      style={{
        flex: 1,
        marginHorizontal: wide ? spacing.md / 2 : 0,
        backgroundColor: colors.background,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          // 距離は読み上げでは「直線で〇メートル」と読ませたいので、カードの名前を組み立てて渡す
          accessibilityLabel={[shop.name, subtitle, budget, distance?.accessibilityLabel]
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
            backgroundColor: pressed ? colors.placeholder : undefined,
          })}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              paddingVertical: spacing.md,
              paddingLeft: wide ? spacing.sm : spacing.md,
              paddingRight: web ? spacing.xs : spacing.md,
            }}
          >
            <View
              style={{
                width: THUMBNAIL,
                height: THUMBNAIL,
                borderRadius: radius.md,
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
            <View style={{ flex: 1, gap: spacing.xs }}>
              <ThemedText variant="cardTitle">{shop.name}</ThemedText>
              {subtitle ? <ThemedText variant="subhead">{subtitle}</ThemedText> : null}
              <ThemedText
                variant="subhead"
                style={{ color: colors.label, fontVariant: ['tabular-nums'] }}
              >
                {budget}
              </ThemedText>
              {distance ? (
                <ThemedText variant="subhead" style={{ fontVariant: ['tabular-nums'] }}>
                  {distance.text}
                </ThemedText>
              ) : null}
            </View>
          </View>
        </Pressable>
        {/* Web はマウスで左にスワイプしにくいので、カードの右に「除外」ボタンを並べる(カードの高さを増やさない)。
          詳細を開くボタンの中に入れると入れ子のボタンになって読み上げで操作できないので、外に置く */}
        {web ? (
          <PaperButton
            mode="text"
            compact
            icon="eye-off-outline"
            onPress={onExclude}
            // 行ごとに朱が並ぶと一覧がうるさくなるので、補足の文字の色にする。
            // Paper は色の値を計算に使うので、CSS 変数ではなく palette の値を渡す(paper-theme.ts と同じ)
            textColor={palette['secondary-label']}
            accessibilityLabel={`${shop.name}を除外`}
            accessibilityHint="この店を検索結果に出さないようにします"
            contentStyle={{ minHeight: minTouchSize }}
            style={{ marginRight: wide ? 0 : spacing.sm }}
          >
            除外
          </PaperButton>
        ) : null}
      </View>
    </View>
  );
}

function ShopRow(props: {
  shop: Shop;
  origin?: LatLng;
  onPress: () => void;
  onExclude: () => void;
  wide?: boolean;
}) {
  if (process.env.EXPO_OS === 'web') return <ShopCard {...props} />;
  return (
    <Swipeable
      renderRightActions={() => <ExcludeAction />}
      rightThreshold={56}
      overshootRight={false}
      friction={1.5}
      onSwipeableOpen={props.onExclude}
      containerStyle={{ flex: 1, overflow: 'visible' }}
    >
      <ShopCard {...props} />
    </Swipeable>
  );
}

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('results');
}

export default function ResultsScreen() {
  const bottomInset = useScrollBottomInset();
  const router = useRouter();
  const params = useLocalSearchParams<SearchRouteParams>();
  const colors = useColors();
  const { rules, addRule, removeRule } = useExclusionRules();
  // 取り消すときに、作ったルールを消す
  const [undo, setUndo] = useState<{ ruleId: string; name: string } | null>(null);

  const {
    query,
    place,
    budgetLimit,
    filters,
    rulesLoaded,
    fetchedCount,
    resultsAvailable,
    filtered,
    breakdown,
  } = useFilteredSearch(params);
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
  const names = useMasterNames(filters);
  // 一覧の上に出す、予算と絞り込みの要約(4項目まで)
  const summary = summarizeConditions({ budgetLimit, filters }, { includeBudget: true, names, maxItems: 4 });
  // 広い画面ではカードを2列に並べる。文字が大きいときは列が細くなりすぎるので、文字の幅で見た画面幅で決める
  const { width, fontScale } = useWindowDimensions();
  const columns = width / fontScale >= twoColumnMinWidth ? 2 : 1;
  // カードの距離は、検索に使った現在地から測る(エリア検索では出さない)
  const origin: LatLng | undefined =
    place?.kind === 'current' ? { lat: place.lat, lng: place.lng } : undefined;

  function exclude(shop: Shop) {
    const existing = rules.find((r) => r.type === 'shop_id' && r.value === shop.id);
    if (existing) return;
    const rule = createShopIdRule(newRuleId(), shop);
    addRule(rule);
    setUndo({ ruleId: rule.id, name: shop.name });
  }

  /** 条件の変更を開く。表示している一覧のルートの条件を渡す(ブラウザの戻る・進むで別の検索に戻ったあとも) */
  function openEditConditions() {
    router.push({ pathname: '/edit-conditions', params: routeParams });
  }

  /** 除外の内訳を開く。0件になったときも、どのルールで外れたかを見て、その場でルールを外せる */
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
        // 列の数は途中で変えられないので、変わったら作り直す
        key={columns}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { paddingHorizontal: spacing.md / 2 } : undefined}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readableContent,
          ...(columns > 1 ? { maxWidth: wideReadableWidth } : null),
          paddingBottom: (undo ? 120 : 0) + bottomInset,
        }}
        data={kept}
        keyExtractor={(shop) => shop.id}
        // 詰まる動きは1列のときだけ。2列では店が列をまたいで動き、かえって追いにくい
        itemLayoutAnimation={columns === 1 ? reflow : undefined}
        renderItem={({ item }) => {
          const row = (
            <ShopRow
              wide={columns > 1}
              shop={item}
              origin={origin}
              onPress={() => router.push({ pathname: '/shop/[id]', params: { id: item.id } })}
              onExclude={() => exclude(item)}
            />
          );
          // 2列のときは列の幅に固定する。件数が奇数でも、最後のカードが行いっぱいに伸びない
          return columns > 1 ? <View style={{ width: `${100 / columns}%` }}>{row}</View> : row;
        }}
        // 行の間は細い線だけ。写真の右端から引いて、店ごとのまとまりを見せる
        ItemSeparatorComponent={() => (
          <View
            style={{
              height: 1,
              marginLeft: columns > 1 ? spacing.md / 2 + spacing.sm : spacing.md + THUMBNAIL + spacing.md,
              marginRight: columns > 1 ? spacing.md / 2 : 0,
              backgroundColor: colors.separator,
            }}
          />
        )}
        ListHeaderComponent={
          <View style={{ padding: spacing.md, gap: spacing.sm }}>
            {/* 件数を大きく出して一覧の入口にする。朱はここだけに使う。横に「条件を変更」を置き、
              文字が大きくて並ばないときは次の行に折り返す。画面の見出しは題名なので、件数は見出しにしない */}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                columnGap: spacing.md,
                rowGap: spacing.sm,
              }}
            >
              <ThemedText
                variant="title"
                accessibilityLiveRegion="polite"
                accessibilityLabel={`候補${kept.length}件`}
                style={{ color: colors.tint, fontVariant: ['tabular-nums'] }}
              >
                {`候補 ${kept.length.toLocaleString('ja-JP')}件`}
              </ThemedText>
              <Button
                title="条件を変更"
                variant="outlined"
                accessibilityHint="この検索の条件を変えて、探し直します"
                onPress={openEditConditions}
              />
            </View>
            {/* 指定した予算と絞り込みの要約。場所と距離は題名にあるので入れない */}
            {summary !== '' ? (
              <ThemedText variant="subhead" style={{ color: colors.label }}>
                {summary}
              </ThemedText>
            ) : null}
            <ThemedText variant="footnote" style={{ fontVariant: ['tabular-nums'] }}>
              {`全${resultsAvailable.toLocaleString('ja-JP')}件中${fetchedCount.toLocaleString('ja-JP')}件を読み込み`}
            </ThemedText>
            {budgetLimit !== null ? (
              <ThemedText variant="subhead" style={{ fontVariant: ['tabular-nums'] }}>
                {`予算の上限 ${formatBudgetLimit(budgetLimit)} を超える${budgetRemoved.length}件は表示していません`}
              </ThemedText>
            ) : null}
            <Section>
              {breakdown.total > 0 ? (
                <NavigationRow
                  label={`除外した${breakdown.total}件の内訳`}
                  accessibilityHint="どの除外ルールで外したかを開きます"
                  onPress={openBreakdown}
                />
              ) : null}
              <NavigationRow
                label="除外ルール"
                accessibilityHint="除外ルールの管理画面を開きます"
                onPress={() => router.push('/rules')}
              />
            </Section>
            {process.env.EXPO_OS === 'web' ? null : (
              <ThemedText variant="footnote">店を左にスワイプすると除外できます。</ThemedText>
            )}
            <CreditFooter withPhotoCredit={hasPhoto} compact />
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
                  ? '除外ルールを削除するか、チェーン店の除外をオフにすると見つかるかもしれません。'
                  : budgetRemoved.length > 0
                    ? '予算の上限を上げると見つかるかもしれません。'
                    : '範囲を広げるか、別のエリアで探してください。'
            }
            actionTitle={
              hasNextPage
                ? '続きを読み込む'
                : breakdown.total > 0
                  ? '除外の内訳を見る'
                  : '条件を変更'
            }
            onAction={
              hasNextPage
                ? () => fetchNextPage()
                : breakdown.total > 0
                  ? openBreakdown
                  : openEditConditions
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
          // 同じ店名の店を続けて除外したときも、新しいバーとして時間を数え直し、読み上げ直す
          key={undo.ruleId}
          message={`「${undo.name}」を除外しました`}
          onUndo={() => {
            removeRule(undo.ruleId);
            setUndo(null);
          }}
          onClose={() => setUndo(null)}
        />
      ) : null}
    </>
  );
}
