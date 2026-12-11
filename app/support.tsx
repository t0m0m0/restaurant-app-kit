// サポート(問い合わせの案内)。「このアプリについて」から開く。Web 版では /support で直接開け、
// ストアのサポートの URL にもこの URL を出す(store.config.json の supportUrl)。
// フォームを替えるときは src/components/contact.ts の URL だけを直せばよく、ストアの情報は変えずに済む。
// 店舗データは出さないのでクレジットは出さない
import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { CONTACT_FORM_URL } from '@/components/contact';
import { ContactFormButton } from '@/components/contact-form-button';
import { NavigationRow, Section } from '@/components/grouped-list';
import { Paragraphs } from '@/components/paragraphs';
import { ThemedText } from '@/components/themed-text';
import { pageMetadata } from '@/lib/seo';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('support');
}

export default function SupportScreen() {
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
      <ThemedText selectable>
        このアプリ(Web 版を含みます)への質問、不具合の報告、要望は、問い合わせフォームから送ってください。
      </ThemedText>

      <View style={{ gap: spacing.sm }}>
        <Section title="問い合わせフォーム">
          <Paragraphs
            items={
              CONTACT_FORM_URL
                ? [
                    'フォームは Google フォームで開きます。Google アカウントへのログインは要りません。',
                    '返信が要るときは、フォームに返信用のメールアドレスを書いてください。書かなかったときは返信しません。',
                    '不具合の報告では、使っている端末(iPhone、Android、Web 版のブラウザ)と、どの画面で何をしたかを書いてもらえると調べやすくなります。',
                  ]
                : ['問い合わせフォームを準備しています。']
            }
          />
        </Section>
        <ContactFormButton />
      </View>

      <Section title="お店の情報について">
        <Paragraphs
          items={[
            '店舗の情報(営業時間、予算、写真など)は、ホットペッパーグルメ Webサービスから取得しています。内容の誤りや予約についての問い合わせは、店舗詳細の「ホットペッパーで予約する」から開くホットペッパーグルメのページで確かめてください。',
          ]}
        />
      </Section>

      <Section title="関連する情報">
        <NavigationRow
          label="プライバシーポリシー"
          onPress={() => router.push('/privacy')}
        />
        <NavigationRow
          label="このアプリの収益について"
          onPress={() => router.push('/about-revenue')}
        />
      </Section>
    </ScrollView>
  );
}
