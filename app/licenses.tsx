// ライセンス画面。同梱したデータの著作権表示と、ホットペッパーのクレジットを出す
import { Linking, ScrollView, View } from 'react-native';

import { HotpepperCredit } from '@/components/hotpepper-credit';
import { NavigationRow, Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { LICENSE_NOTICES } from '@/features/licenses/notices';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

export default function LicensesScreen() {
  const bottomInset = useScrollBottomInset();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readableContent,
        padding: spacing.md,
        paddingBottom: spacing.md + bottomInset,
        gap: spacing.lg,
      }}
    >
      <Section
        title="店舗情報"
        footer="店舗の情報は、リクルートが提供するホットペッパーグルメ Webサービスから取得しています。"
      >
        <View style={{ paddingVertical: spacing.xs }}>
          <HotpepperCredit />
        </View>
      </Section>

      {LICENSE_NOTICES.map((notice) => (
        <View key={notice.name} style={{ gap: spacing.sm }}>
          <Section title={notice.name} footer={notice.usage}>
            <NavigationRow
              label={`${notice.name} の配布元を開く`}
              accessibilityHint="ブラウザで配布元のページを開きます"
              onPress={() => Linking.openURL(notice.url)}
            />
          </Section>
          <View style={{ gap: spacing.sm, paddingHorizontal: spacing.md }}>
            <ThemedText variant="headline" accessibilityRole="header">
              {notice.license}
            </ThemedText>
            <ThemedText variant="footnote" selectable>
              {notice.text}
            </ThemedText>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
