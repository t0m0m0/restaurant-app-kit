// 検索画面(ホーム)。ロゴの下に「今回の条件」と「いつも除外するお店」の2区画を並べ、
// 「この条件で探す」を画面の下に固定する(フェーズ13、18)。広い画面では2区画を横に並べ、ボタンを条件のすぐ下に置く。
// 条件はその検索だけ、除外は次の検索にも使うので、区画と色を分けている
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AffiliateBanner } from '@/components/affiliate-banner';
import { BottomActionBar, useBottomActionFixed } from '@/components/bottom-action';
import { Icon } from '@/components/icon';
import { SiteLogo } from '@/components/site-logo';
import { ThemedText } from '@/components/themed-text';
import { useDocumentTitle } from '@/components/web-document-title';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { RulesPanel } from '@/features/exclusion/rules-panel';
import { SearchAction } from '@/features/search/search-action';
import { SearchForm } from '@/features/search/search-form';
import { useStartSearch } from '@/features/search/use-start-search';
import { PAGES, pageMetadata } from '@/lib/seo';
import {
  minTouchSize,
  readableContent,
  spacing,
  useColors,
  useScrollBottomInset,
  useWideLayout,
} from '@/theme';

/** 広い画面で、2区画を横に並べたときの全体の幅 */
const WIDE_WIDTH = 1000;

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('index');
}

export default function SearchScreen() {
  useDocumentTitle(PAGES.index.title);
  const insets = useSafeAreaInsets();
  const bottomInset = useScrollBottomInset();
  const search = useStartSearch();
  const wide = useWideLayout();
  const canFix = useBottomActionFixed();
  const fixed = canFix && !wide;
  const [barHeight, setBarHeight] = useState(0);
  // 取り消しのバーは、固定したボタンの上に出す
  const { remove, undoBar, visible: undoVisible } = useRemoveWithUndo({
    bottomOffset: fixed ? barHeight + spacing.sm : 0,
  });

  const action = <SearchAction title="この条件で探す" search={search} />;
  const form = (
    <SearchForm
      // 現在地のエラーはエリアで探すときには関係ないので消す
      onModeChange={(mode) => (mode === 'area' ? search.clearLocationError() : undefined)}
    />
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readableContent,
          ...(wide ? { maxWidth: WIDE_WIDTH } : null),
          // 中身が短いときも画面の高さいっぱいに広げる
          flexGrow: 1,
          // 取り消しのバーが最後の行を隠さないように、バーのぶん空ける。
          // 固定したボタンはスクロールの外にあるので、そのぶんは空けなくてよい
          paddingBottom: (fixed ? 0 : bottomInset) + (undoVisible ? 120 : 0),
        }}
      >
        <View
          style={{
            paddingTop: insets.top + (wide ? spacing.xl : spacing.md),
            paddingHorizontal: spacing.md,
          }}
        >
          <SiteLogo inline={wide} />
        </View>
        {wide ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: spacing.xl,
              paddingHorizontal: spacing.md,
              paddingTop: spacing.lg,
              paddingBottom: spacing.xl,
            }}
          >
            <View style={{ flex: 1, gap: spacing.lg }}>
              {form}
              <View style={{ gap: spacing.sm }}>{action}</View>
            </View>
            <View style={{ flex: 1 }}>
              <RulesPanel boxed onRemoveKeyword={remove} />
            </View>
          </View>
        ) : (
          <>
            <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.lg + spacing.xs }}>
              {form}
            </View>
            <RulesPanel onRemoveKeyword={remove} />
            {fixed ? null : <View style={{ padding: spacing.md, gap: spacing.sm }}>{action}</View>}
          </>
        )}
        <HomeFooter />
      </ScrollView>
      {fixed ? <BottomActionBar onHeight={setBarHeight}>{action}</BottomActionBar> : null}
      {undoBar}
    </View>
  );
}

/** バナー広告と、アプリ全体の案内(収益、プライバシーポリシー、問い合わせ、ライセンス)への入口 */
function HomeFooter() {
  const router = useRouter();
  const colors = useColors();
  return (
    <View style={{ paddingVertical: spacing.sm, gap: spacing.md }}>
      <View style={{ paddingHorizontal: spacing.md }}>
        <AffiliateBanner />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="このアプリについて"
        accessibilityHint="収益、プライバシーポリシー、問い合わせ、ライセンスの案内を開きます"
        onPress={() => router.push('/about')}
        style={({ pressed }) => ({
          alignSelf: 'flex-start',
          minHeight: minTouchSize,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing.md,
          backgroundColor: pressed ? colors.placeholder : undefined,
        })}
      >
        <ThemedText variant="subhead">このアプリについて</ThemedText>
        <Icon name="chevron" />
      </Pressable>
    </View>
  );
}
