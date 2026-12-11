// 「このアプリについて」。検索画面(トップ)から開く。アプリ全体の案内(収益、プライバシーポリシー、問い合わせ、ライセンス)への入口。
// 店舗データは出さないのでクレジットは出さない
import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';

import { NavigationRow, Section } from '@/components/grouped-list';
import { pageMetadata } from '@/lib/seo';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('about');
}

export default function AboutScreen() {
  const bottomInset = useScrollBottomInset();
  const router = useRouter();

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
      <Section>
        <NavigationRow
          label="このアプリの収益について"
          onPress={() => router.push('/about-revenue')}
        />
        <NavigationRow
          label="プライバシーポリシー"
          onPress={() => router.push('/privacy')}
        />
        <NavigationRow label="問い合わせ" onPress={() => router.push('/support')} />
        <NavigationRow label="ライセンス" onPress={() => router.push('/licenses')} />
      </Section>
    </ScrollView>
  );
}
