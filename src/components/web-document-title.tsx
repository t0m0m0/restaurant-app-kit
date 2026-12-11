// Web 版で、ヘッダーのタイトルをページの title にも使う(ブラウザのタブや履歴で画面を見分けられるように)。
// 画面がタイトルを変えても(エリアの階層、検索した場所など)、ヘッダーと同じ文言になる。
// 拡大したときや長いタイトル(検索した場所の名前など)でも読めるよう、2行まで折り返す。
// iOS と Android では使わない
import { useIsFocused } from 'expo-router';
import type { HeaderTitle } from 'expo-router/react-navigation';
import { useEffect, type ComponentProps } from 'react';

import { SiteHeaderTitle } from '@/components/site-header-title';
import { SITE_NAME } from '@/components/site-name';

export function WebHeaderTitle(props: ComponentProps<typeof HeaderTitle>) {
  const focused = useIsFocused();
  const title = typeof props.children === 'string' ? props.children : undefined;
  useEffect(() => {
    if (focused && title) document.title = title === SITE_NAME ? SITE_NAME : `${title} | ${SITE_NAME}`;
  }, [focused, title]);
  return <SiteHeaderTitle {...props} />;
}
