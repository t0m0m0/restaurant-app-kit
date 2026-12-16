// 検索画面(ホーム)。上から「場所と予算」「検索から外すお店」「さらに絞り込む」を並べ、
// 「この条件で探す」を画面の下に固定する(フェーズ13)。場所を選んだすぐ下に除外の設定を置き、
// チェーン店とキーワードを外せるようにする。除外の設定はここだけでする(フェーズ15)
import { useRouter } from 'expo-router';

import { AffiliateBanner } from '@/components/affiliate-banner';
import { NavigationRow, Section } from '@/components/grouped-list';
import { SearchFormScreen } from '@/features/search/search-form-screen';
import { pageMetadata } from '@/lib/seo';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('index');
}

export default function SearchScreen() {
  const router = useRouter();
  return (
    <SearchFormScreen
      actionTitle="この条件で探す"
      footer={
        // バナー広告と、アプリ全体の案内(収益、プライバシーポリシー、問い合わせ、ライセンス)への入口
        <>
          <AffiliateBanner />
          <Section>
            <NavigationRow
              label="このアプリについて"
              accessibilityHint="収益、プライバシーポリシー、問い合わせ、ライセンスの案内を開きます"
              onPress={() => router.push('/about')}
            />
          </Section>
        </>
      }
    />
  );
}
