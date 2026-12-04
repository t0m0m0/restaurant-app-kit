// 除外するキーワードの全件。除外ルールの画面には新しい数件しか出さないので、残りはここで見る。
// オンオフと削除は各行でする。店舗データは出さないのでクレジットも出さない
import { ScrollView, View } from 'react-native';

import { Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { KeywordRuleRow, useKeywordRules } from '@/features/exclusion/keyword-rows';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

export default function KeywordRulesScreen() {
  const bottomInset = useScrollBottomInset();
  const keywords = useKeywordRules();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readableContent,
        padding: spacing.md,
        paddingBottom: spacing.md + bottomInset,
      }}
    >
      <Section title={`${keywords.length}件(新しい順)`}>
        {keywords.length === 0 ? (
          <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}>
            <ThemedText variant="subhead">まだありません</ThemedText>
          </View>
        ) : null}
        {keywords.map((rule) => (
          <KeywordRuleRow key={rule.id} rule={rule} />
        ))}
      </Section>
    </ScrollView>
  );
}
