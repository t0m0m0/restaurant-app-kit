// 「いつも除外するお店」のシート(フェーズ18)。検索結果の「N件を除外中」から開く。
// 上にホームと同じ除外の区画を、この検索で当たった件数付きで置く。下に、この検索で除外した店を1つの一覧で出す。
// 複数のルールに当たった店も1行にし、当たった理由をすべて並べる。
// 予算の上限で外した店は検索条件による絞り込みなので、ここには出さない
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { BottomActionBar } from '@/components/bottom-action';
import { Button } from '@/components/button';
import { CreditFooter } from '@/components/hotpepper-credit';
import { Sheet } from '@/components/sheet';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { UndoBar } from '@/components/undo-bar';
import { useDocumentTitle } from '@/components/web-document-title';
import { useChainVerdicts } from '@/features/chain/chain-context';
import { ExcludedShopRow } from '@/features/exclusion/excluded-shop-rows';
import { exclusionReasons } from '@/features/exclusion/format';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { RulesPanel } from '@/features/exclusion/rules-panel';
import { errorMessage } from '@/features/search/api';
import {
  searchParamsForRoute,
  useFilteredSearch,
  type SearchRouteParams,
} from '@/features/search/use-filtered-search';
import { extractBrand } from '@/lib/chain';
import type { KeywordRule } from '@/lib/exclusion';
import { PAGES, pageMetadata } from '@/lib/seo';
import { spacing, useColors } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('exclusions/index');
}

export default function ExclusionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<SearchRouteParams>();
  const { rules } = useExclusionRules();
  const { query, filtered, breakdown, place } = useFilteredSearch(params);
  const { setNotChain } = useChainVerdicts();
  useDocumentTitle(PAGES['exclusions/index'].title);
  // 「表示する」と訂正した直後に出す、取り消しのバー。取り消しのバーは一度に1つだけ出す
  const [corrected, setCorrected] = useState<string | null>(null);
  const [barHeight, setBarHeight] = useState(0);
  const bottomOffset = barHeight + spacing.sm;
  const removal = useRemoveWithUndo({ bottomOffset, fill: true });

  function showBrand(brand: string) {
    setNotChain(brand, true);
    removal.dismiss();
    setCorrected(brand);
  }

  function removeKeyword(rule: KeywordRule) {
    setCorrected(null);
    removal.remove(rule);
  }

  /** 一覧に戻る。Web でこの画面を直接開いたときは、戻る先がないので同じ条件の一覧を開く */
  function close() {
    if (router.canGoBack()) router.back();
    else if (place) router.replace({ pathname: '/results', params: searchParamsForRoute(params) });
    else router.replace('/');
  }

  const loaded = query.data !== undefined;
  const chainRuleId = rules.find((rule) => rule.type === 'chain')?.id;
  const excluded = loaded ? filtered.excluded : [];
  const overlap = excluded.some(({ ruleIds }) => ruleIds.length > 1);

  return (
    <Sheet
      title={PAGES['exclusions/index'].title}
      tone="exclude"
      closeLabel="閉じて検索結果に戻る"
      onClose={close}
    >
      <FlatList
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          // 取り消しのバーが最後の行を隠さないように、バーのぶん空ける(検索結果と同じ)
          paddingBottom: spacing.md + (corrected || removal.visible ? 120 : 0),
        }}
        data={excluded}
        keyExtractor={({ shop }, index) => `${shop.id}-${index}`}
        ListHeaderComponent={
          <>
            <RulesPanel
              title={false}
              breakdown={loaded ? breakdown : undefined}
              onRemoveKeyword={removeKeyword}
            />
            {loaded ? (
              <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.sm }}>
                <ThemedText
                  variant="cardTitle"
                  accessibilityRole="header"
                  aria-level={3}
                  accessibilityLiveRegion="polite"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {`この検索で除外した店 ${breakdown.total.toLocaleString('ja-JP')}件`}
                </ThemedText>
                {overlap ? (
                  <ThemedText variant="footnote">複数に当てはまる店も1件と数えます。</ThemedText>
                ) : null}
                {breakdown.total === 0 ? <ThemedText variant="subhead">ありません。</ThemedText> : null}
              </View>
            ) : query.error ? (
              <MessageState
                title="店舗を読み込めませんでした"
                message={errorMessage(query.error)}
                actionTitle="再読み込み"
                onAction={() => query.refetch()}
              />
            ) : place ? (
              <View style={{ height: 160 }}>
                <LoadingState label="読み込んでいます" />
              </View>
            ) : null}
          </>
        }
        renderItem={({ item: { shop, ruleIds } }) => {
          const brand =
            chainRuleId !== undefined && ruleIds.includes(chainRuleId)
              ? extractBrand(shop.name)
              : undefined;
          return (
            <ExcludedShopRow
              name={shop.name}
              reasons={exclusionReasons(ruleIds, rules)}
              brand={brand}
              onPress={() => router.push({ pathname: '/shop/[id]', params: { id: shop.id } })}
              onShowBrand={showBrand}
            />
          );
        }}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={excluded.length > 0 ? <CreditFooter withPhotoCredit={false} /> : undefined}
      />
      <BottomActionBar onHeight={setBarHeight}>
        <Button
          title={loaded ? `候補${filtered.kept.length.toLocaleString('ja-JP')}件を見る` : '検索結果に戻る'}
          onPress={close}
        />
      </BottomActionBar>
      {corrected ? (
        <UndoBar
          key={corrected}
          bottomOffset={bottomOffset}
          fill
          message={`「${corrected}」を検索結果に表示します`}
          onUndo={() => {
            setNotChain(corrected, false);
            setCorrected(null);
          }}
          onClose={() => setCorrected(null)}
        />
      ) : null}
      {removal.undoBar}
    </Sheet>
  );
}

function Separator() {
  const colors = useColors();
  return <View style={{ height: 1, marginLeft: spacing.md, backgroundColor: colors.separator }} />;
}
