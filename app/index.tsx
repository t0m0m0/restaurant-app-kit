// 検索画面(ホーム)。上から「場所と予算」「検索から外すお店」「さらに絞り込む」を並べ、
// 「この条件で探す」を画面の下に固定する(フェーズ13)。場所を選んだすぐ下に除外の設定を置き、
// 除外ルールの画面を開かずにチェーン店とキーワードを外せるようにする
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { AffiliateBanner } from '@/components/affiliate-banner';
import { BottomActionBar, useBottomActionFixed } from '@/components/bottom-action';
import { Button } from '@/components/button';
import { NavigationRow, Section } from '@/components/grouped-list';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { SearchForm } from '@/features/search/search-form';
import { LocationErrorMessage } from '@/features/search/location-error';
import { useStartSearch } from '@/features/search/use-start-search';
import { pageMetadata } from '@/lib/seo';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('index');
}

export default function SearchScreen() {
  const router = useRouter();
  const bottomInset = useScrollBottomInset();
  const search = useStartSearch();
  const fixed = useBottomActionFixed();
  const [barHeight, setBarHeight] = useState(0);
  // 取り消しのバーは、固定したボタンの上に出す
  const { remove, undoBar, visible: undoVisible } = useRemoveWithUndo({
    bottomOffset: fixed ? barHeight + spacing.sm : 0,
  });

  const action = (
    <>
      {search.locationError ? <LocationErrorMessage error={search.locationError} /> : null}
      <Button
        title="この条件で探す"
        loading={search.locating}
        disabled={!search.canSearch}
        accessibilityHint={search.canSearch ? undefined : '中エリアを選ぶと探せます'}
        onPress={() => search.start()}
      />
    </>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readableContent,
          // 中身が短いときも画面の高さいっぱいに広げ、「このアプリについて」を一番下に置く
          flexGrow: 1,
          padding: spacing.md,
          // 取り消しのバーが最後の行を隠さないように、バーのぶん空ける。
          // 固定したボタンはスクロールの外にあるので、そのぶんは空けなくてよい
          paddingBottom: spacing.md + (fixed ? 0 : bottomInset) + (undoVisible ? 120 : 0),
          gap: spacing.lg,
        }}
      >
        <SearchForm
          // 現在地のエラーはエリアで探すときには関係ないので消す
          onModeChange={(mode) => (mode === 'area' ? search.clearLocationError() : undefined)}
          onRemoveKeyword={remove}
        />

        {fixed ? null : <View style={{ gap: spacing.sm }}>{action}</View>}

        {/* バナー広告と、アプリ全体の案内(収益、プライバシーポリシー、問い合わせ、ライセンス)への入口。
            検索の操作の邪魔をしないよう、余った高さを上に取って画面の一番下に置く */}
        <View style={{ marginTop: 'auto', paddingTop: spacing.xl, gap: spacing.lg }}>
          <AffiliateBanner />
          <Section>
            <NavigationRow
              label="このアプリについて"
              accessibilityHint="収益、プライバシーポリシー、問い合わせ、ライセンスの案内を開きます"
              onPress={() => router.push('/about')}
            />
          </Section>
        </View>
      </ScrollView>
      {fixed ? <BottomActionBar onHeight={setBarHeight}>{action}</BottomActionBar> : null}
      {undoBar}
    </View>
  );
}
