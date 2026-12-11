// Web 版で、ヘッダーのタイトルをページの title にも使う(ブラウザのタブや履歴で画面を見分けられるように)。
// 画面がタイトルを変えても(エリアの階層、検索した場所など)、ヘッダーと同じ文言になる。
// 形はサーバーの HTML の title(src/lib/seo.ts の documentTitle)と同じにする。
// 拡大したときや長いタイトル(検索した場所の名前など)でも読めるよう、2行まで折り返す。
// iOS と Android では使わない
import { useIsFocused } from 'expo-router';
import type { HeaderTitle } from 'expo-router/react-navigation';
import { useEffect, type ComponentProps } from 'react';

import { SiteHeaderTitle } from '@/components/site-header-title';
import { documentTitle } from '@/lib/seo';

export function WebHeaderTitle(props: ComponentProps<typeof HeaderTitle>) {
  const focused = useIsFocused();
  const title = typeof props.children === 'string' ? props.children : undefined;
  useEffect(() => {
    if (focused && title) document.title = documentTitle(title);
  }, [focused, title]);
  return <SiteHeaderTitle {...props} />;
}
