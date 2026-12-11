// トップページのヘッダーの見出し。アプリ名のあとに、小さめの文字で説明を添える
import { HeaderTitle } from 'expo-router/react-navigation';
import { Text } from 'react-native';
import type { ComponentProps } from 'react';

import { SITE_NAME, SITE_TAGLINE } from '@/components/site-name';

const TAGLINE_FONT_SIZE = 12;

export function SiteHeaderTitle(props: ComponentProps<typeof HeaderTitle>) {
  // トップ以外の画面のタイトルは、そのまま出す
  if (props.children !== SITE_NAME) return <HeaderTitle {...props} numberOfLines={2} />;
  // HeaderTitle の children の型は string だが、実体は Text なので入れ子の Text も描ける
  const children = (
    <>
      {SITE_NAME}
      {/* 説明は題名の太字を継がず、本文の太さにする */}
      <Text style={{ fontSize: TAGLINE_FONT_SIZE, fontWeight: '400' }}>{` ${SITE_TAGLINE}`}</Text>
    </>
  ) as unknown as string;
  return <HeaderTitle {...props} numberOfLines={2} children={children} />;
}
