// アプリ名(朱のロゴ)と、小さめの文字の説明。ホームと、広い画面の検索結果の上に置く
import { View } from 'react-native';

import { SITE_NAME, SITE_TAGLINE } from '@/components/site-name';
import { spacing } from '@/theme';

import { ThemedText } from './themed-text';

export function SiteLogo({
  heading = true,
  inline = false,
}: {
  /** 画面の見出しにするか。ほかに見出しがある画面では false */
  heading?: boolean;
  /** 説明を横に並べる(広い画面)。ふつうは下に置く */
  inline?: boolean;
}) {
  return (
    <View
      style={
        inline
          ? { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: spacing.md }
          : { gap: 2 }
      }
    >
      <ThemedText
        variant="logo"
        accessibilityRole={heading ? 'header' : undefined}
        aria-level={heading ? 1 : undefined}
      >
        {SITE_NAME}
      </ThemedText>
      <ThemedText variant="footnote">{SITE_TAGLINE}</ThemedText>
    </View>
  );
}
