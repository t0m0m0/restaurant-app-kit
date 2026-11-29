// 文字のスタイル。Apple のテキストスタイルに合わせた大きさにする。
// 端末の文字サイズ設定に追従させるため、allowFontScaling は切らない
import type { TextStyle } from 'react-native';

import { colors } from './colors';

export const type = {
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.label },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', color: colors.label },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400', color: colors.label },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400', color: colors.secondaryLabel },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', color: colors.secondaryLabel },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;
