// プライバシーポリシー。「このアプリについて」から開く。Web 版では /privacy で直接開け、ストアにもこの URL を出す。
// 書いてあることは、アプリの実際の動きに合わせる(送るもの: src/features/search、src/lib/analytics.ts、
// 端末に保存するもの: src/lib/storage、問い合わせで受け取るもの: src/components/contact.ts のフォーム、
// アフィリエイトの事業者: src/components/affiliate-provider.ts)。
// 動きを変えたら、ここも直す。
// 店舗データは出さないのでクレジットは出さない
import { ScrollView, View } from 'react-native';

import { AFFILIATE_PROVIDER_NAME } from '@/components/affiliate-provider';
import { CONTACT_FORM_BODY_ENTRY_ID, CONTACT_FORM_URL } from '@/components/contact';
import { ContactFormButton } from '@/components/contact-form-button';
import { Section } from '@/components/grouped-list';
import { Paragraphs } from '@/components/paragraphs';
import { ThemedText } from '@/components/themed-text';
import { pageMetadata } from '@/lib/seo';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

/** このポリシーを定めた日。内容を変えたら更新する */
const EFFECTIVE_DATE = '2026年12月17日';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('privacy');
}

export default function PrivacyScreen() {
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
      <ThemedText selectable>
        このアプリ(Web 版を含みます)の運営者は、利用者の情報を次のとおり扱います。このアプリには会員登録やログインがなく、アプリを使うだけでは、名前やメールアドレスなど、利用者を特定する情報を集めません。{CONTACT_FORM_URL ? '問い合わせフォームに書いてもらったものだけは受け取ります(下の「問い合わせ」)。' : ''}
      </ThemedText>

      <Section title="端末の中にだけ保存するもの">
        <Paragraphs
          items={[
            '除外ルール(除外するキーワード、除外した店の店舗IDと、利用者が付けた名前)と、「チェーンではない」と利用者が訂正したブランド名を、端末の中に保存します。Web 版ではブラウザの保存領域(localStorage)に保存します。',
            'これらは運営者のサーバーにも、ほかのサービスにも送りません。アプリを削除するか、Web 版ではブラウザのサイトのデータを消すと、消えます。',
            '店舗の情報(店名、写真など)は端末に保存しません。',
          ]}
        />
      </Section>

      <Section title="検索のときに送るもの">
        <Paragraphs
          items={[
            '店を探すために、検索の条件を運営者のサーバーに送り、サーバーからリクルートの「ホットペッパーグルメ Webサービス」に問い合わせます。送るのは、選んだエリア、または現在地(緯度と経度)と範囲です。',
            '店舗詳細を直接開いたときは、その店の店舗IDを送ります。チェーン店かどうかの判定は端末の中で行い、ブランド名は送りません。',
            '除外ルールと予算の上限は送りません。除外と予算での絞り込みは、端末の中で行います。',
          ]}
        />
      </Section>

      <Section title="位置情報">
        <Paragraphs
          items={[
            '位置情報は、「現在地の近く」で探すときだけ、許可をもらってから使います。検索のたびに取得し、上のとおり検索と、検索結果に出す店までの距離の計算にだけ使います。距離は端末の中で計算し、そのために位置情報をどこかへ送ることはありません。',
            '運営者は位置情報を保存しません。ただし、サーバーのアクセスの記録(下を参照)に、検索のときの緯度と経度が残ることがあります。',
          ]}
        />
      </Section>

      <Section title="サーバーのアクセスの記録">
        <Paragraphs
          items={[
            '運営者のサーバーは Expo(EAS Hosting)の上で動いています。サーバーを動かすために、ホスティングの事業者が、アクセスの記録(IPアドレス、日時、リクエストの内容など)を一定期間残すことがあります。',
            '運営者は、この記録を、障害の調査と、利用の回数を数えるためだけに見ます。',
          ]}
        />
      </Section>

      <Section title="利用の計測">
        <Paragraphs
          items={[
            '数えるのは、店舗詳細の「ホットペッパーで予約する」ボタンが押された回数だけです。どの店のボタンか、位置情報、検索の条件、除外ルールは送りません。',
            '広告や分析のための外部のツール(SDK)は使っていません。',
          ]}
        />
      </Section>

      <Section title="ほかのサービスに移るとき">
        <Paragraphs
          items={[
            '店の写真は、ホットペッパーグルメの画像サーバーから端末が直接読み込みます。',
            `「ホットペッパーで予約する」ボタンは、ホットペッパーグルメの店舗ページを開きます。アフィリエイトリンクにしているときは、アフィリエイトの事業者(${AFFILIATE_PROVIDER_NAME})を経由して開き、その事業者が予約の成立を確かめるために Cookie などを使うことがあります。`,
            '店舗詳細の「Google マップで見る」ボタンは、店名と住所(住所がない店では緯度と経度)を入れた Google マップの検索を開きます。このとき、Google にその店名と住所が届きます。運営者から Google に、位置情報、検索の条件、除外ルールは送りません。',
            `アフィリエイトリンクにしているときは、検索画面の下にバナー広告を出します。バナーの画像は、アフィリエイトの事業者(${AFFILIATE_PROVIDER_NAME})のサーバーから端末が直接読み込みます。このとき、その事業者に、IPアドレスや端末とブラウザの種類などが届き、事業者が Cookie などを使うことがあります。運営者からその事業者に、検索の条件、位置情報、除外ルールは送りません。バナーを押すと、事業者を経由して広告の飛び先を開きます。`,
            '移った先での情報の扱いは、それぞれのサービスのプライバシーポリシーによります。',
          ]}
        />
      </Section>

      <Section title="このポリシーを変えるとき">
        <Paragraphs
          items={[
            `内容を変えるときは、このページで知らせます。定めた日: ${EFFECTIVE_DATE}`,
          ]}
        />
      </Section>

      {CONTACT_FORM_URL ? (
        <View style={{ gap: spacing.sm }}>
          <Section title="問い合わせ">
            <Paragraphs
              items={[
                '問い合わせは、次のフォーム(Google フォーム)で受け付けます。このポリシーについての問い合わせも、このフォームから送ってください。',
                'フォームで受け取るのは、書いてもらった問い合わせの内容と、返信が要る人が書いた返信用のメールアドレスだけです。メールアドレスは書かなくても送れます。',
                ...(CONTACT_FORM_BODY_ENTRY_ID
                  ? [
                      '店舗詳細の「チェーン店として報告」からフォームを開くと、本文に報告であることと、その店のホットペッパーグルメの店舗IDが入った状態で開きます。店名は入りません。送るかどうかはフォームの画面で決められ、送らなければ運営者には届きません。報告は、チェーン店の辞書を直すことにだけ使います。',
                    ]
                  : []),
                '受け取ったものは、返信と、不具合の調査やアプリの改善にだけ使います。メールアドレスは返信にだけ使い、ほかのサービスに渡したり、広告に使ったりしません。',
                'フォームの内容は Google のサーバーに保存されます。Google での情報の扱いは、Google のプライバシーポリシーによります。',
              ]}
            />
          </Section>
          <ContactFormButton />
        </View>
      ) : null}
    </ScrollView>
  );
}
