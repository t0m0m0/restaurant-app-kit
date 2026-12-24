// 個別に除外した店の全件。「いつも除外するお店」の「個別に除外した店」から開く(フェーズ15、18)。
// 削除は各行でする。店舗データは出さないのでクレジットも出さない
import { ScrollView, View } from 'react-native';

import { Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { ShopRuleRow, useShopRules } from '@/features/exclusion/shop-rows';
import { pageMetadata } from '@/lib/seo';
import { readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('rules/shops');
}

export default function ShopRulesScreen() {
  const bottomInset = useScrollBottomInset();
  const colors = useColors();
  const { saveFailed } = useExclusionRules();
  const shops = useShopRules();

  const { remove, undoBar, visible } = useRemoveWithUndo();

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readableContent,
          padding: spacing.md,
          // 取り消しのバーが最後の行を隠さないように、バーのぶん空ける(検索結果と同じ)
          paddingBottom: spacing.md + (visible ? 120 : 0) + bottomInset,
        }}
      >
        {saveFailed ? (
          <ThemedText selectable style={{ color: colors.error, paddingBottom: spacing.md }} accessibilityLiveRegion="polite">
            除外ルールを端末に保存できませんでした。アプリを閉じるまでは使えますが、次に開いたときには残っていません。
          </ThemedText>
        ) : null}
        <Section title={`${shops.length}件(新しい順)`}>
          {shops.length === 0 ? (
            <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs, gap: spacing.xs }}>
              <ThemedText variant="subhead">まだありません</ThemedText>
              <ThemedText variant="footnote">
                検索結果の行の右の除外ボタンか、店舗詳細の「この店を除外」を押すと除外できます。
              </ThemedText>
            </View>
          ) : null}
          {shops.map((rule) => (
            <ShopRuleRow key={rule.id} rule={rule} onDelete={remove} />
          ))}
        </Section>
      </ScrollView>
      {undoBar}
    </>
  );
}
