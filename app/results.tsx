// 検索結果の一覧。予算の上限で絞り、除外ルールを当てた店を出す。
// 上に場所と条件の要約(押すと条件の変更のシート)、その下に件数と「N件を除外中」(押すと除外のシート)を固定する。
// 広い画面では左に条件と除外を置き、シートを開かずに変えられるようにする(フェーズ18)。
// 店は行の右のボタンで除外する。iOS と Android では左へのスワイプでも除外できる
import { Stack, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CreditFooter } from '@/components/hotpepper-credit';
import { Icon } from '@/components/icon';
import { SiteLogo } from '@/components/site-logo';
import { SITE_NAME, SITE_TAGLINE } from '@/components/site-name';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { UndoBar } from '@/components/undo-bar';
import { useDocumentTitle } from '@/components/web-document-title';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { RulesPanel } from '@/features/exclusion/rules-panel';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import { errorMessage } from '@/features/search/api';
import { useSearchConditions } from '@/features/search/conditions';
import { formatBudgetLimit } from '@/features/search/format';
import { useMasterNames } from '@/features/search/master-names';
import { useRestoredConditions } from '@/features/search/restore-conditions';
import { ResultsHeader } from '@/features/search/results-header';
import { ResultsSummaryBar } from '@/features/search/results-summary-bar';
import { SearchAction } from '@/features/search/search-action';
import { SearchForm } from '@/features/search/search-form';
import { ShopRowView, THUMBNAIL } from '@/features/search/shop-row';
import { UnknownConditionsNotice } from '@/features/search/unknown-conditions-notice';
import {
  searchParamsForRoute,
  useFilteredSearch,
  type SearchRouteParams,
} from '@/features/search/use-filtered-search';
import { useStartSearch } from '@/features/search/use-start-search';
import { summarizeConditions } from '@/lib/condition-summary';
import type { LatLng } from '@/lib/distance';
import { createShopIdRule, type ExclusionBreakdown, type KeywordRule } from '@/lib/exclusion';
import type { Shop } from '@/lib/shop';
import { pageMetadata } from '@/lib/seo';
import {
  minTouchSize,
  readableContent,
  sidebarWidth,
  spacing,
  useColors,
  useScrollBottomInset,
  useWideLayout,
  wideReadableWidth,
} from '@/theme';

// 文字の高さで見た画面の高さ(height / fontScale)がこれ以上なら、件数の帯を一覧の上に固定する
const PIN_SUMMARY_MIN_HEIGHT = 560;

/** 2列に並べるときの、1列の最小の幅(文字の幅で見る)。これより細いと店名が何行にも折り返す */
const MIN_COLUMN_WIDTH = 380;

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
        backgroundColor: colors.exclude,
      }}
      // 読み上げではカードのアクション(この店を除外)で同じ操作をする
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Icon name="hide" color={colors.onExclude} />
      <ThemedText variant="headline" style={{ color: colors.onExclude }} maxFontSizeMultiplier={1.4}>
        除外
      </ThemedText>
    </View>
  );
}

function ShopRow(props: { shop: Shop; origin?: LatLng; onPress: () => void; onExclude: () => void }) {
  if (process.env.EXPO_OS === 'web') return <ShopRowView {...props} />;
  return (
    <Swipeable
      renderRightActions={() => <ExcludeAction />}
      rightThreshold={56}
      overshootRight={false}
      friction={1.5}
      onSwipeableOpen={props.onExclude}
      containerStyle={{ overflow: 'visible' }}
    >
      <ShopRowView {...props} />
    </Swipeable>
  );
}

/**
 * 広い画面で一覧の左に置く、「今回の条件」と「いつも除外するお店」。
 * 条件は、一覧のルートの条件を入れてから出す(リンクで直接開いたときと、ブラウザの戻る・進むのあとも一覧と合うように)
 */
function Sidebar({
  params,
  breakdown,
  onRemoveKeyword,
}: {
  params: SearchRouteParams;
  breakdown?: ExclusionBreakdown;
  onRemoveKeyword: (rule: KeywordRule) => void;
}) {
  const router = useRouter();
  const navigation = useNavigation();
  const search = useStartSearch();
  const { replaceAll } = useSearchConditions();
  const restored = useRestoredConditions(params);
  const ready = restored.status === 'ready';
  const key = JSON.stringify(searchParamsForRoute(params));

  const [applied, setApplied] = useState(false);

  // 画面に出る前に入れる。前の条件のフォームが一瞬見えないようにする
  useLayoutEffect(() => {
    if (restored.status !== 'ready') return;
    replaceAll(restored.conditions);
    setApplied(true);
    // 検索ごとに一度だけ入れる。入力の途中や、選択の画面から戻ったときには入れ直さない
  }, [key, ready]);

  return (
    <ScrollView
      style={{ width: sidebarWidth, flexGrow: 0, flexShrink: 0 }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: spacing.xl, gap: spacing.lg }}
    >
      {/* エリアの名前を引き終えるまでは、前の条件で探したり、入れた条件が上書きされたりしないよう、フォームを出さない */}
      {restored.status === 'loading' || (ready && !applied) ? (
        <View style={{ height: 320 }}>
          <LoadingState label="条件を読み込んでいます" />
        </View>
      ) : (
        <>
          <UnknownConditionsNotice unknown={ready ? restored.unknown : []} />
          <SearchForm
            onModeChange={(mode) => (mode === 'area' ? search.clearLocationError() : undefined)}
          />
          <View style={{ gap: spacing.sm }}>
            <SearchAction
              title="この条件で探す"
              search={search}
              // 今の一覧を新しい一覧で置き換える。戻ると検索画面に戻る
              open={(next) => {
                // 現在地を取っている間に別の画面を開いたときは、その画面を置き換えない
                if (navigation.isFocused()) router.replace({ pathname: '/results', params: next });
              }}
            />
          </View>
        </>
      )}
      <RulesPanel boxed breakdown={breakdown} onRemoveKeyword={onRemoveKeyword} />
    </ScrollView>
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
  const placeLabel = params.label ?? '検索結果';
  useDocumentTitle(placeLabel);
  const { rules, addRule, removeRule } = useExclusionRules();
  // 広い画面の左で、キーワードを削除したときの取り消し
  const removal = useRemoveWithUndo();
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
  // 上に出す、予算と絞り込みの要約(4項目まで)
  const summary = summarizeConditions({ budgetLimit, filters }, { includeBudget: true, names, maxItems: 4 });
  const { width, height, fontScale } = useWindowDimensions();
  const wide = useWideLayout();
  // 一覧に使える幅。広い画面では左の条件の段と、間の余白を除く
  const listWidth = wide
    ? Math.min(width, wideReadableWidth) - spacing.md * 2 - sidebarWidth - spacing.xl
    : width;
  // 文字が大きいときは列が細くなりすぎるので、文字の幅で見て決める
  const columns = wide && listWidth / fontScale >= MIN_COLUMN_WIDTH * 2 ? 2 : 1;
  // 文字の高さで見た画面が低いとき(横向き、文字を大きくしたとき、ブラウザで拡大したとき)は固定しない。
  // 固定した帯が画面の多くを占め、店が見えなくなるため。そのときは今までどおり一覧と一緒にスクロールする
  const pinSummary = height / fontScale >= PIN_SUMMARY_MIN_HEIGHT;
  // カードの距離は、検索に使った現在地から測る(エリア検索では出さない)
  const origin: LatLng | undefined =
    place?.kind === 'current' ? { lat: place.lat, lng: place.lng } : undefined;

  function exclude(shop: Shop) {
    const existing = rules.find((r) => r.type === 'shop_id' && r.value === shop.id);
    if (existing) return;
    const rule = createShopIdRule(newRuleId(), shop);
    addRule(rule);
    // 取り消しのバーは一度に1つだけ出す
    removal.dismiss();
    setUndo({ ruleId: rule.id, name: shop.name });
  }

  /** 条件の変更を開く。表示している一覧のルートの条件を渡す(ブラウザの戻る・進むで別の検索に戻ったあとも) */
  function openEditConditions() {
    router.push({ pathname: '/edit-conditions', params: routeParams });
  }

  /** 除外のシートを開く。0件になったときも、どのルールで除外したかを見て、その場で除外を変えられる */
  function openExclusions() {
    router.push({ pathname: '/exclusions', params: routeParams });
  }

  function loadMore() {
    if (hasNextPage && !isFetchingNextPage && !error) fetchNextPage();
  }

  /** アプリの中に戻る先がないとき(リンクで直接開いたとき)は検索画面に移る */
  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  const screen = <Stack.Screen options={{ headerShown: false, title: placeLabel }} />;
  const header = wide ? (
    <WideHeader />
  ) : (
    <View style={{ width: '100%', maxWidth: readableContent.maxWidth, alignSelf: 'center' }}>
      <ResultsHeader
        place={placeLabel}
        conditions={place ? summary || '予算の指定なし' : undefined}
        onBack={goBack}
        onEdit={place ? openEditConditions : undefined}
      />
    </View>
  );

  /** 狭い画面は上から、広い画面は左に条件と除外、右に中身を置く */
  function layout(main: ReactNode) {
    return (
      <View style={{ flex: 1 }}>
        {screen}
        {header}
        {wide ? (
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              gap: spacing.xl,
              width: '100%',
              maxWidth: wideReadableWidth,
              alignSelf: 'center',
              paddingHorizontal: spacing.md,
              paddingTop: spacing.md,
            }}
          >
            <Sidebar
              params={params}
              breakdown={data === undefined ? undefined : breakdown}
              onRemoveKeyword={(rule) => {
                setUndo(null);
                removal.remove(rule);
              }}
            />
            <View style={{ flex: 1, minWidth: 0 }}>{main}</View>
          </View>
        ) : (
          main
        )}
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
        {removal.undoBar}
      </View>
    );
  }

  if (!place) {
    return layout(
      <MessageState
        title="検索条件がありません"
        actionTitle="検索画面に戻る"
        onAction={() => router.dismissTo('/')}
      />,
    );
  }

  if (data === undefined) {
    return layout(
      error ? (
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
      ),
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

  // 件数と「N件を除外中」。スクロールしても見えるよう、一覧の外に固定する。
  // 読み込んだ件数、予算で外した件数、クレジットは一覧と一緒にスクロールさせ、固定する高さを小さく保つ
  const summaryBar = (
    <ResultsSummaryBar
      count={kept.length}
      fetchedCount={fetchedCount}
      excludedCount={breakdown.total}
      onOpenExclusions={openExclusions}
    />
  );
  const undoVisible = undo !== null || removal.visible;

  return layout(
    <>
      {wide ? (
        <ThemedText
          variant="title"
          accessibilityRole="header"
          aria-level={1}
          style={{ paddingHorizontal: spacing.md }}
        >
          {placeLabel}
        </ThemedText>
      ) : null}
      {pinSummary ? (
        <View
          style={{
            backgroundColor: colors.background,
            borderBottomWidth: 1,
            borderBottomColor: colors.separator,
          }}
        >
          <View style={wide ? null : readableContent}>{summaryBar}</View>
        </View>
      ) : null}
      <Animated.FlatList
        // 列の数は途中で変えられないので、変わったら作り直す
        key={columns}
        style={{ flex: 1 }}
        numColumns={columns}
        contentContainerStyle={{
          ...(wide ? null : readableContent),
          paddingBottom: (undoVisible ? 120 : 0) + bottomInset,
        }}
        data={kept}
        keyExtractor={(shop) => shop.id}
        // 詰まる動きは1列のときだけ。2列では店が列をまたいで動き、かえって追いにくい
        itemLayoutAnimation={columns === 1 ? reflow : undefined}
        renderItem={({ item }) => {
          const row = (
            <ShopRow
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
              marginLeft: columns > 1 ? spacing.md : spacing.md + THUMBNAIL + spacing.sm + spacing.xs,
              backgroundColor: colors.separator,
            }}
          />
        )}
        ListHeaderComponent={
          <>
            {pinSummary ? null : summaryBar}
            <View
              style={{
                paddingHorizontal: spacing.md,
                paddingTop: pinSummary ? spacing.sm : 0,
                paddingBottom: spacing.md,
                gap: 2,
              }}
            >
              <ThemedText variant="footnote" style={{ fontVariant: ['tabular-nums'] }}>
                {`全${resultsAvailable.toLocaleString('ja-JP')}件中${fetchedCount.toLocaleString('ja-JP')}件を読み込みました`}
              </ThemedText>
              {budgetLimit !== null ? (
                <ThemedText variant="footnote" style={{ fontVariant: ['tabular-nums'] }}>
                  {`予算の上限 ${formatBudgetLimit(budgetLimit)} を超える${budgetRemoved.length}件は表示していません`}
                </ThemedText>
              ) : null}
              <CreditFooter withPhotoCredit={hasPhoto} compact />
            </View>
          </>
        }
        ListFooterComponent={footer}
        ListEmptyComponent={
          <MessageState
            title="条件に合うお店がありません"
            message={
              hasNextPage
                ? 'ここまでに読み込んだお店はすべて除外しました。続きを読み込むと見つかるかもしれません。'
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
                  ? '除外を見直す'
                  : '条件を変更'
            }
            onAction={
              hasNextPage
                ? () => fetchNextPage()
                : breakdown.total > 0
                  ? openExclusions
                  : openEditConditions
            }
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshing={isRefetching && !isFetchingNextPage}
        onRefresh={() => refetch()}
      />
    </>,
  );
}

/** 広い画面の上の、ロゴ。押すと検索画面に戻る */
function WideHeader() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        width: '100%',
        maxWidth: wideReadableWidth,
        alignSelf: 'center',
        alignItems: 'flex-start',
        paddingTop: insets.top + spacing.md,
        paddingHorizontal: spacing.md,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${SITE_NAME} ${SITE_TAGLINE}、検索画面に戻る`}
        onPress={() => router.dismissTo('/')}
        style={({ pressed }) => ({
          minHeight: minTouchSize,
          justifyContent: 'center',
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <SiteLogo inline heading={false} />
      </Pressable>
    </View>
  );
}
