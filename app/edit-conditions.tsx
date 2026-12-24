// 条件の変更(フェーズ14、18)。検索結果の一覧のルートの条件を、ホームと同じフォームに入れてシートで開く。
// 除外は検索ごとの条件ではないので、ここには置かない(除外のシートで変える)。
// 「この条件で再検索」で新しい検索として一覧を開き直し、この画面と元の一覧を履歴から外す。
// 閉じるボタンと戻る操作では元の一覧に戻り、ホームのフォームも開く前の条件に戻す
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { BottomActionBar, useBottomActionFixed } from '@/components/bottom-action';
import { Sheet } from '@/components/sheet';
import { LoadingState } from '@/components/state-view';
import { useDocumentTitle } from '@/components/web-document-title';
import { pickConditions, useSearchConditions } from '@/features/search/conditions';
import { useRestoredConditions } from '@/features/search/restore-conditions';
import { SearchAction } from '@/features/search/search-action';
import { SearchForm } from '@/features/search/search-form';
import { UnknownConditionsNotice } from '@/features/search/unknown-conditions-notice';
import type { SearchRouteParams } from '@/features/search/use-filtered-search';
import { useStartSearch } from '@/features/search/use-start-search';
import { PAGES, pageMetadata } from '@/lib/seo';
import { spacing, useScrollBottomInset } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('edit-conditions');
}

type Route = { name: string; key?: string; params?: object };

export default function EditConditionsScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const bottomInset = useScrollBottomInset();
  const search = useStartSearch();
  const fixed = useBottomActionFixed();
  useDocumentTitle(PAGES['edit-conditions'].title);
  const params = useLocalSearchParams<SearchRouteParams>();
  const restored = useRestoredConditions(params);
  const conditions = useSearchConditions();
  // 開く前のホームの条件。閉じるボタンと戻る操作で元に戻す
  const before = useRef(pickConditions(conditions));
  const searched = useRef(false);
  const [applied, setApplied] = useState(false);
  const { replaceAll } = conditions;

  // Web でこの画面を直接開いたとき(元の一覧がないとき)と、条件を戻せないときは、検索画面に移る
  useEffect(() => {
    if (!router.canGoBack() || restored.status === 'none') router.replace('/');
    // 開いたときに一度だけ確かめる
  }, [restored.status === 'none']);

  useEffect(() => {
    if (restored.status !== 'ready') return;
    replaceAll(restored.conditions);
    setApplied(true);
    const snapshot = before.current;
    return () => {
      if (!searched.current) replaceAll(snapshot);
    };
    // エリアの名前を引き終えたときに一度だけ入れる
  }, [restored.status]);

  // 閉じたかどうか。現在地を取っている間に閉じたら、取り終えても一覧を開かない
  const closed = useRef(false);
  useEffect(() => {
    closed.current = false;
    return () => {
      closed.current = true;
    };
  }, []);

  /** 新しい検索の一覧を開き、この画面と元の一覧を履歴から外す。戻ると検索画面に戻る */
  function openResults(next: Record<string, string>) {
    // 閉じたあとや、エリアなどの選択の画面を開いている間に現在地が取れたときは、履歴を変えない
    if (closed.current || !navigation.isFocused()) return;
    searched.current = true;
    const state = navigation.getState();
    if (!state) {
      router.replace({ pathname: '/results', params: next });
      return;
    }
    let routes: Route[] = state.routes.slice(0, state.index);
    if (routes.at(-1)?.name === 'results') routes = routes.slice(0, -1);
    // アプリの中の履歴に検索画面がないとき(リンクで一覧を直接開いたとき)は、戻ると検索画面に行けるよう下に置く。
    // Web では再読み込みより前の履歴をブラウザが持っているので、元の一覧の履歴を新しい一覧で置き換えるだけにする
    if (routes.length === 0 && process.env.EXPO_OS !== 'web') routes = [{ name: 'index' }];
    const nextRoutes = [...routes, { name: 'results', params: next }];
    navigation.dispatch({
      type: 'RESET',
      payload: { ...state, routes: nextRoutes, index: nextRoutes.length - 1 },
    });
  }

  const action = <SearchAction title="この条件で再検索" search={search} open={openResults} />;

  return (
    <Sheet
      title={PAGES['edit-conditions'].title}
      closeLabel="条件を変えずに閉じる"
      onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    >
      {restored.status !== 'ready' || !applied ? (
        <View style={{ height: 320 }}>
          <LoadingState label="条件を読み込んでいます" />
        </View>
      ) : (
        <>
          <ScrollView
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: spacing.md,
              paddingTop: spacing.sm,
              paddingBottom: spacing.lg + (fixed ? 0 : bottomInset),
              gap: spacing.md,
            }}
          >
            <UnknownConditionsNotice unknown={restored.unknown} />
            <SearchForm
              title={false}
              // 現在地のエラーはエリアで探すときには関係ないので消す
              onModeChange={(mode) => (mode === 'area' ? search.clearLocationError() : undefined)}
            />
            {fixed ? null : <View style={{ gap: spacing.sm }}>{action}</View>}
          </ScrollView>
          {fixed ? <BottomActionBar>{action}</BottomActionBar> : null}
        </>
      )}
    </Sheet>
  );
}
