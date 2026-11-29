import { useColorScheme } from 'react-native';

import { minTouchSize, palette, radius, space, typography, type Colors } from './tokens';

export { minTouchSize, palette, radius, space, typography };
export type { Colors, ColorScheme, TypographyVariant } from './tokens';

export type Theme = {
  scheme: 'light' | 'dark';
  colors: Colors;
};

/** 端末のライト/ダーク設定に合わせたテーマ */
export function useTheme(): Theme {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, colors: palette[scheme] };
}
