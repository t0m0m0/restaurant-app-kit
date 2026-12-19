// 除外の内訳。ルールごとの件数と、そのルールで外れた店の名前を出す。ここから、チェーン店のルールはオンオフ、キーワードと店のルールは削除ができる。
// 予算の上限で外した店は検索条件による絞り込みなので、ここには出さない。
// チェーン店のルールを先頭に置き、ほかはルールの順に並べる。店はルールごとに先頭の数件だけ出し、全件はルールごとの画面で見る。
// チェーン店のルールで外れた店には判定の理由を出し、ブランドごとに「検索結果に表示する」と訂正できる
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { SectionList, View } from 'react-native';

import { CreditFooter } from '@/components/hotpepper-credit';
import { DeleteRow, NavigationRow, ToggleRow } from '@/components/grouped-list';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { UndoBar } from '@/components/undo-bar';
import { useChainVerdicts } from '@/features/chain/chain-context';
import { errorMessage } from '@/features/search/api';
import {
  chainRuleFirst,
  EXCLUDED_SHOP_PREVIEW_COUNT,
  ExcludedShopRow,
} from '@/features/exclusion/excluded-shop-rows';
import { ruleKind, ruleTitle } from '@/features/exclusion/format';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import {
  searchParamsForRoute,
  useFilteredSearch,
  type SearchRouteParams,
} from '@/features/search/use-filtered-search';
import type { ExclusionRule, KeywordRule, ShopIdRule } from '@/lib/exclusion';
import type { Shop } from '@/lib/shop';
import { pageMetadata } from '@/lib/seo';
import { radius, readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

type SectionData = { rule: ExclusionRule; count: number; data: Shop[] };

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('exclusions/index');
}

export default function ExclusionsScreen() {
  const bottomInset = useScrollBottomInset();
  const router = useRouter();
  const colors = useColors();
  const params = useLocalSearchParams<SearchRouteParams>();
  const { rules, setEnabled } = useExclusionRules();
  const { query, breakdown, fetchedCount } = useFilteredSearch(params);
  const { setNotChain } = useChainVerdicts();
  // 「検索結果に表示する」と訂正した直後に出す、取り消しのバー
  const [corrected, setCorrected] = useState<string | null>(null);

  // ルールの削除と、その取り消しのバー。取り消しのバーは一度に1つだけ出す
  const removal = useRemoveWithUndo();

  function correct(brand: string) {
    setNotChain(brand, true);
    removal.dismiss();
    setCorrected(brand);
  }

  function removeRule(rule: KeywordRule | ShopIdRule) {
    setCorrected(null);
    removal.remove(rule);
  }
  // この画面でオフにしたチェーン店のルールも、オンに戻せるように残しておく
  const [shownIds, setShownIds] = useState<string[]>([]);

  useEffect(() => {
    setShownIds((current) => {
      const ids = breakdown.byRule.map((b) => b.rule.id).filter((id) => !current.includes(id));
      return ids.length === 0 ? current : [...current, ...ids];
    });
  }, [breakdown]);

  if (query.data === undefined) {
    return query.error ? (
      <MessageState
        title="店舗を読み込めませんでした"
        message={errorMessage(query.error)}
        actionTitle="再読み込み"
        onAction={() => query.refetch()}
      />
    ) : (
      <LoadingState label="読み込んでいます" />
    );
  }

  // チェーン店のルールを先頭に、ほかはルールの順に並べる。表示し始めたあとにオフにしたルールは0件で残す。削除したルールは消える。
  // 店は先頭の数件だけ出す
  const sections: SectionData[] = chainRuleFirst(
    rules
      .filter((rule) => shownIds.includes(rule.id))
      .map((rule) => {
        const b = breakdown.byRule.find((x) => x.rule.id === rule.id);
        const shops = b?.shops ?? [];
        return { rule, count: b?.count ?? 0, data: shops.slice(0, EXCLUDED_SHOP_PREVIEW_COUNT) };
      }),
  );

  const hasMore = (section: SectionData) => section.count > section.data.length;
  const last = (section: SectionData, index: number) =>
    index === section.data.length - 1 && !hasMore(section);

  return (
    <>
      <SectionList
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readableContent,
          padding: spacing.md,
          // 取り消しのバーが最後の行を隠さないように、バーのぶん空ける(検索結果と同じ)
          paddingBottom: spacing.md + (corrected || removal.visible ? 120 : 0) + bottomInset,
        }}
        sections={sections}
        keyExtractor={(shop, index) => `${shop.id}-${index}`}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <ThemedText
            variant="subhead"
            accessibilityLiveRegion="polite"
            style={{
              paddingHorizontal: spacing.md,
              paddingBottom: spacing.md,
              fontVariant: ['tabular-nums'],
            }}
          >
            {`読み込んだ${fetchedCount.toLocaleString('ja-JP')}件のうち、${breakdown.total}件を除外しています。`}
          </ThemedText>
        }
        renderSectionHeader={({ section }) => (
          <View
            style={{
              marginTop: spacing.md,
              backgroundColor: colors.groupedRow,
              borderTopLeftRadius: radius.md,
              borderTopRightRadius: radius.md,
              borderBottomLeftRadius: section.data.length === 0 ? radius.md : 0,
              borderBottomRightRadius: section.data.length === 0 ? radius.md : 0,
              borderCurve: 'continuous',
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                paddingHorizontal: spacing.md,
                paddingTop: spacing.sm + spacing.xs,
                gap: spacing.xs,
              }}
            >
              <ThemedText variant="footnote">{ruleKind(section.rule)}</ThemedText>
              <ThemedText variant="headline" accessibilityRole="header">
                {`${ruleTitle(section.rule)}(${section.count}件)`}
              </ThemedText>
            </View>
            {section.rule.type === 'chain' ? (
              <ToggleRow
                label="このルールを使う"
                accessibilityLabel={`${ruleTitle(section.rule)}を使う`}
                detail={
                  section.rule.enabled ? undefined : 'オフにしました。オンに戻すと、また除外します。'
                }
                value={section.rule.enabled}
                onValueChange={(v) => setEnabled(section.rule.id, v)}
              />
            ) : (
              <DeleteRow
                label="このルールを削除"
                deleteLabel={`${ruleTitle(section.rule)}を削除`}
                onDelete={() => removeRule(section.rule as KeywordRule | ShopIdRule)}
              />
            )}
            {section.data.length > 0 ? <Separator /> : null}
          </View>
        )}
        renderItem={({ item, index, section }) => (
          <View
            style={{
              backgroundColor: colors.groupedRow,
              borderBottomLeftRadius: last(section, index) ? radius.md : 0,
              borderBottomRightRadius: last(section, index) ? radius.md : 0,
              borderCurve: 'continuous',
              overflow: 'hidden',
            }}
          >
            {index > 0 ? <Separator /> : null}
            <ExcludedShopRow shop={item} rule={section.rule} onCorrect={correct} />
          </View>
        )}
        renderSectionFooter={({ section }) =>
          hasMore(section) ? (
            <View
              style={{
                backgroundColor: colors.groupedRow,
                borderBottomLeftRadius: radius.md,
                borderBottomRightRadius: radius.md,
                borderCurve: 'continuous',
                overflow: 'hidden',
              }}
            >
              <Separator />
              <NavigationRow
                label="すべての店"
                value={`${section.count}件`}
                accessibilityHint={`${ruleTitle(section.rule)}で除外した店をすべて表示します`}
                onPress={() =>
                  router.push({
                    pathname: '/exclusions/[rule]',
                    params: { ...searchParamsForRoute(params), rule: section.rule.id },
                  })
                }
              />
            </View>
          ) : null
        }
        ListEmptyComponent={<MessageState title="除外した店はありません" />}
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
      {removal.undoBar}
    </>
  );
}

function Separator() {
  const colors = useColors();
  return <View style={{ height: 1, marginLeft: spacing.md, backgroundColor: colors.separator }} />;
}
