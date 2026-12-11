// 除外するキーワードの全件。除外ルールの画面には新しい数件しか出さないので、残りはここで見る。
// 削除は各行でする。店舗データは出さないのでクレジットも出さない
import { ScrollView, View } from 'react-native';

import { Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { KeywordRuleRow, useKeywordRules } from '@/features/exclusion/keyword-rows';
import { pageMetadata } from '@/lib/seo';
import { readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('rules/keywords');
}

export default function KeywordRulesScreen() {
  const bottomInset = useScrollBottomInset();
  const colors = useColors();
  const { saveFailed } = useExclusionRules();
  const keywords = useKeywordRules();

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
        <Section title={`${keywords.length}件(新しい順)`}>
          {keywords.length === 0 ? (
            <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}>
              <ThemedText variant="subhead">まだありません</ThemedText>
            </View>
          ) : null}
          {keywords.map((rule) => (
            <KeywordRuleRow key={rule.id} rule={rule} onDelete={remove} />
          ))}
        </Section>
      </ScrollView>
      {undoBar}
    </>
  );
}
