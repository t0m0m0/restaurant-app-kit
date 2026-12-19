// 除外の内訳で、1つのルールで外れた店の全件。内訳の画面にはルールごとに先頭の数件しか出さないので、残りはここで見る。
// 検索条件は内訳の画面と同じものを受け取り、同じ検索の結果から数える。店舗データを出すのでクレジットも出す
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { CreditFooter } from '@/components/hotpepper-credit';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { UndoBar } from '@/components/undo-bar';
import { useChainVerdicts } from '@/features/chain/chain-context';
import { ExcludedShopRow } from '@/features/exclusion/excluded-shop-rows';
import { ruleKind, ruleTitle } from '@/features/exclusion/format';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { errorMessage } from '@/features/search/api';
import { useFilteredSearch, type SearchRouteParams } from '@/features/search/use-filtered-search';
import { pageMetadata } from '@/lib/seo';
import { radius, readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('exclusions/[rule]');
}

export default function ExcludedByRuleScreen() {
  const bottomInset = useScrollBottomInset();
  const colors = useColors();
  const params = useLocalSearchParams<SearchRouteParams & { rule: string }>();
  const { rules } = useExclusionRules();
  const { query, breakdown } = useFilteredSearch(params);
  const { setNotChain } = useChainVerdicts();
  const [corrected, setCorrected] = useState<string | null>(null);

  function correct(brand: string) {
    setNotChain(brand, true);
    setCorrected(brand);
  }

  const rule = rules.find((r) => r.id === params.rule);
  const header = <Stack.Screen options={{ title: rule ? ruleTitle(rule) : '除外した店' }} />;

  if (query.data === undefined) {
    return (
      <>
        {header}
        {query.error ? (
          <MessageState
            title="店舗を読み込めませんでした"
            message={errorMessage(query.error)}
            actionTitle="再読み込み"
            onAction={() => query.refetch()}
          />
        ) : (
          <LoadingState label="読み込んでいます" />
        )}
      </>
    );
  }

  if (!rule) {
    return (
      <>
        {header}
        <MessageState title="このルールは削除されています" />
      </>
    );
  }

  const shops = breakdown.byRule.find((b) => b.rule.id === rule.id)?.shops ?? [];

  return (
    <>
      {header}
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readableContent,
          padding: spacing.md,
          paddingBottom: spacing.md + bottomInset,
        }}
        data={shops}
        keyExtractor={(shop, index) => `${shop.id}-${index}`}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: spacing.xs }}>
            <ThemedText variant="footnote">{ruleKind(rule)}</ThemedText>
            <ThemedText
              variant="headline"
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {`${ruleTitle(rule)}(${shops.length}件)`}
            </ThemedText>
          </View>
        }
        renderItem={({ item, index }) => (
          <View
            style={{
              backgroundColor: colors.groupedRow,
              borderTopLeftRadius: index === 0 ? radius.md : 0,
              borderTopRightRadius: index === 0 ? radius.md : 0,
              borderBottomLeftRadius: index === shops.length - 1 ? radius.md : 0,
              borderBottomRightRadius: index === shops.length - 1 ? radius.md : 0,
              borderCurve: 'continuous',
              overflow: 'hidden',
            }}
          >
            {index > 0 ? (
              <View
                style={{ height: 1, marginLeft: spacing.md, backgroundColor: colors.separator }}
              />
            ) : null}
            <ExcludedShopRow shop={item} rule={rule} onCorrect={correct} />
          </View>
        )}
        ListEmptyComponent={<MessageState title="このルールで除外した店はありません" />}
        ListFooterComponent={<CreditFooter withPhotoCredit={false} />}
      />
      {corrected ? (
        <UndoBar
          message={`「${corrected}」を検索結果に表示するとしました`}
          onUndo={() => {
            setNotChain(corrected, false);
            setCorrected(null);
          }}
          onClose={() => setCorrected(null)}
        />
      ) : null}
    </>
  );
}
