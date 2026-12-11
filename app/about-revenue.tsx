// 「このアプリの収益について」。「このアプリについて」から開く。
// 店舗データは出さないのでクレジットは出さない
import { ScrollView } from 'react-native';

import { AFFILIATE_PROVIDER_NAME } from '@/components/affiliate-provider';
import { Section } from '@/components/grouped-list';
import { Paragraphs } from '@/components/paragraphs';
import { useAppConfig } from '@/features/shop/config';
import { pageMetadata } from '@/lib/seo';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('about-revenue');
}

export default function AboutRevenueScreen() {
  const bottomInset = useScrollBottomInset();
  const { affiliate } = useAppConfig();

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
      <Section title="収益の得かた">
        <Paragraphs
          items={[
            'このアプリは無料で使えます。収益は、店舗詳細の「ホットペッパーで予約する」ボタンをアフィリエイトリンクにすることと、検索画面の下にバナー広告を出すことで得ます。',
            `アフィリエイトリンクから予約が成立すると、アフィリエイトの事業者(${AFFILIATE_PROVIDER_NAME})を通じて、アプリの運営者が紹介料を受け取ることがあります。`,
            'アフィリエイトリンクにしているときは、予約ボタンの近くに「広告」と表示します。バナー広告にも「広告」と表示します。',
          ]}
        />
      </Section>

      <Section title="いまの状態">
        <Paragraphs
          items={[
            affiliate.enabled
              ? '予約ボタンはアフィリエイトリンクです。検索画面の下にバナー広告を出しています。'
              : '予約ボタンはアフィリエイトリンクではありません。ホットペッパーグルメの店舗ページをそのまま開きます。バナー広告も出していません。',
          ]}
        />
      </Section>

      <Section title="しないこと">
        <Paragraphs
          items={[
            '飲食店から掲載料や上位表示の対価を受け取りません。',
            '検索結果の並び順や、除外するかどうかの判定に、アフィリエイトの有無を使いません。',
            '店舗の情報を売ったり、ほかのサービスに渡したりしません。',
          ]}
        />
      </Section>

      <Section title="計測すること">
        <Paragraphs
          items={[
            '数えるのは、予約ボタンが押された回数だけです。',
            'どの店のボタンが押されたか、位置情報、検索の条件、除外ルールは送りません。除外ルールは端末の中にだけ保存します。',
          ]}
        />
      </Section>
    </ScrollView>
  );
}
