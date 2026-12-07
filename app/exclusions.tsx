// 除外の内訳。ルールごとの件数と、そのルールで外れた店の名前を出す。ここから、チェーン店のルールはオンオフ、キーワードと店のルールは削除ができる。
// 予算の上限で外した店は検索条件による絞り込みなので、ここには出さない。
// チェーン店のルールで外れた店には判定の理由を出し、ブランドごとに「検索結果に表示する」と訂正できる
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, SectionList, View } from 'react-native';

import { CreditFooter } from '@/components/hotpepper-credit';
import { Icon } from '@/components/icon';
import { DeleteRow, ToggleRow } from '@/components/grouped-list';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { UndoBar } from '@/components/undo-bar';
import { useChainVerdicts } from '@/features/chain/chain-context';
import { errorMessage } from '@/features/search/api';
import { chainReason, ruleKind, ruleTitle } from '@/features/exclusion/format';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { useFilteredSearch, type SearchRouteParams } from '@/features/search/use-filtered-search';
import { extractBrand, judgeShop } from '@/lib/chain';
import type { ExclusionRule, KeywordRule, ShopIdRule } from '@/lib/exclusion';
import type { Shop } from '@/lib/shop';
import {
  minTouchSize,
  radius,
  readableContent,
  spacing,
  useColors,
  useScrollBottomInset,
} from '@/theme';

type SectionData = { rule: ExclusionRule; count: number; data: Shop[] };

export default function ExclusionsScreen() {
  const bottomInset = useScrollBottomInset();
  const router = useRouter();
  const colors = useColors();
  const params = useLocalSearchParams<SearchRouteParams>();
  const { rules, setEnabled } = useExclusionRules();
  const { query, breakdown, fetchedCount } = useFilteredSearch(params);
  const { knowledge, setNotChain } = useChainVerdicts();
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

  // ルールの順に並べる。表示し始めたあとにオフにしたルールは0件で残す。削除したルールは消える
  const sections: SectionData[] = rules
    .filter((rule) => shownIds.includes(rule.id))
    .map((rule) => {
      const b = breakdown.byRule.find((x) => x.rule.id === rule.id);
      return { rule, count: b?.count ?? 0, data: b?.shops ?? [] };
    });

  const last = (section: SectionData, index: number) => index === section.data.length - 1;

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
                  section.rule.enabled ? undefined : 'オフにしました。オンに戻すと、また外します。'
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
            {section.data.length > 0 ? (
              <View
                style={{ height: 1, marginLeft: spacing.md, backgroundColor: colors.separator }}
              />
            ) : null}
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
            {index > 0 ? (
              <View
                style={{ height: 1, marginLeft: spacing.md, backgroundColor: colors.separator }}
              />
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityHint="店舗の詳細を開きます"
              onPress={() => router.push({ pathname: '/shop/[id]', params: { id: item.id } })}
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
                <ThemedText>{item.name}</ThemedText>
                {section.rule.type === 'chain' ? (
                  <ThemedText variant="subhead">
                    {chainReason(judgeShop(item, knowledge))}
                  </ThemedText>
                ) : null}
              </View>
              <Icon name="chevron" />
            </Pressable>
            {section.rule.type === 'chain' ? (
              <CorrectChainButton brand={extractBrand(item.name)} onPress={correct} />
            ) : null}
          </View>
        )}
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
        accessibilityHint="このブランドの店を、チェーン店として外さないようにします"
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
