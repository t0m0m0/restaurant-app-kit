// 「このアプリの収益について」。設定画面(除外ルール)から開く。
// 店舗データは出さないのでクレジットは出さない
import { ScrollView, View } from 'react-native';

import { Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { useAppConfig } from '@/features/shop/config';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

function Paragraphs({ items }: { items: string[] }) {
  return (
    <View style={{ gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}>
      {items.map((text) => (
        <ThemedText key={text} selectable>
          {text}
        </ThemedText>
      ))}
    </View>
  );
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
            'このアプリは無料で使えます。収益は、店舗詳細の「ホットペッパーで予約する」ボタンをアフィリエイトリンクにすることで得ます。',
            'アフィリエイトリンクから予約が成立すると、アフィリエイトの事業者を通じて、アプリの運営者が紹介料を受け取ることがあります。',
            'アフィリエイトリンクにしているときは、予約ボタンの近くに「広告」と表示します。',
          ]}
        />
      </Section>

      <Section title="いまの状態">
        <Paragraphs
          items={[
            affiliate.enabled
              ? '予約ボタンはアフィリエイトリンクです。'
              : '予約ボタンはアフィリエイトリンクではありません。ホットペッパーグルメの店舗ページをそのまま開きます。',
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
