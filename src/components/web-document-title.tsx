// Web 版で、ヘッダーのタイトルをページの title にも使う(ブラウザのタブや履歴で画面を見分けられるように)。
// 画面がタイトルを変えても(エリアの階層、検索した場所など)、ヘッダーと同じ文言になる。
// 形はサーバーの HTML の title(src/lib/seo.ts の documentTitle)と同じにする。
// 拡大したときや長いタイトル(検索した場所の名前など)でも読めるよう、2行まで折り返す。
// ヘッダーを自分で描く画面(ホーム、検索結果、シート)は、useDocumentTitle を直接呼ぶ。
// iOS と Android では何もしない
import { useIsFocused } from 'expo-router';
import { HeaderTitle } from 'expo-router/react-navigation';
import { useEffect, type ComponentProps } from 'react';

import { documentTitle } from '@/lib/seo';

export function useDocumentTitle(title: string | undefined) {
  const focused = useIsFocused();
  useEffect(() => {
    if (process.env.EXPO_OS === 'web' && focused && title) document.title = documentTitle(title);
  }, [focused, title]);
}

export function WebHeaderTitle(props: ComponentProps<typeof HeaderTitle>) {
  useDocumentTitle(typeof props.children === 'string' ? props.children : undefined);
  return <HeaderTitle {...props} numberOfLines={2} />;
}
