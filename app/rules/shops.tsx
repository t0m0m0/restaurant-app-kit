// 除外した店の全件。除外ルールの画面には新しい数件しか出さないので、残りはここで見る。
// オンオフと削除は各行でする。店舗データは出さないのでクレジットも出さない
import { ScrollView, View } from 'react-native';

import { Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { ShopRuleRow, useShopRules } from '@/features/exclusion/shop-rows';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

export default function ShopRulesScreen() {
  const bottomInset = useScrollBottomInset();
  const shops = useShopRules();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readableContent,
        padding: spacing.md,
        paddingBottom: spacing.md + bottomInset,
      }}
    >
      <Section title={`${shops.length}件(新しい順)`}>
        {shops.length === 0 ? (
          <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}>
            <ThemedText variant="subhead">まだありません</ThemedText>
          </View>
        ) : null}
        {shops.map((rule) => (
          <ShopRuleRow key={rule.id} rule={rule} />
        ))}
      </Section>
    </ScrollView>
  );
}
