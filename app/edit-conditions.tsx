// 条件の変更(フェーズ14)。検索結果の一覧のルートの条件を、ホームと同じフォームに入れて開く。
// 「この条件で再検索」で新しい検索として一覧を開き直し、この画面と元の一覧を履歴から外す。
// 「キャンセル」と戻る操作では元の一覧に戻り、ホームのフォームも開く前の条件に戻す
import { Stack, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { HeaderButton } from '@/components/header-button';
import { Icon } from '@/components/icon';
import { LoadingState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { pickConditions, useSearchConditions } from '@/features/search/conditions';
import { unknownMessage, useRestoredConditions } from '@/features/search/restore-conditions';
import { SearchFormScreen } from '@/features/search/search-form-screen';
import type { SearchRouteParams } from '@/features/search/use-filtered-search';
import { pageMetadata } from '@/lib/seo';
import { radius, spacing, useColors } from '@/theme';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('edit-conditions');
}

type Route = { name: string; key?: string; params?: object };

export default function EditConditionsScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const colors = useColors();
  const params = useLocalSearchParams<SearchRouteParams>();
  const restored = useRestoredConditions(params);
  const conditions = useSearchConditions();
  // 開く前のホームの条件。キャンセルと戻る操作で元に戻す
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

  // 閉じたかどうか。現在地を取っている間にキャンセルや戻る操作で閉じたら、取り終えても一覧を開かない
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

  const header = (
    <Stack.Screen
      options={{
        headerBackVisible: false,
        headerLeft: () => (
          <HeaderButton
            title="キャンセル"
            accessibilityHint="条件を変えずに検索結果に戻ります"
            onPress={() => router.back()}
          />
        ),
      }}
    />
  );

  if (restored.status !== 'ready' || !applied) {
    return (
      <>
        {header}
        <LoadingState label="条件を読み込んでいます" />
      </>
    );
  }

  return (
    <>
      {header}
      <SearchFormScreen
        actionTitle="この条件で再検索"
        open={openResults}
        header={
          restored.unknown.length > 0 ? (
            <View
              accessibilityRole="alert"
              style={{
                flexDirection: 'row',
                gap: spacing.sm,
                padding: spacing.md,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                backgroundColor: colors.tertiaryContainer,
              }}
            >
              <Icon name="info" color={colors.onTertiaryContainer} />
              <ThemedText selectable style={{ flex: 1, color: colors.onTertiaryContainer }}>
                {`前の検索の条件の一部を元に戻せませんでした。${unknownMessage(restored.unknown)}。`}
              </ThemedText>
            </View>
          ) : null
        }
      />
    </>
  );
}
