// 文字のスタイル。Apple のテキストスタイルに合わせた大きさにする。
// 端末の文字サイズ設定に追従させるため、allowFontScaling は切らない
//
// 色は useColors() で今のライト/ダークに合わせて取るので、ここには色の名前だけを置く
import type { TextStyle } from 'react-native';

import type { Colors } from './colors';

export const type = {
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** 文字のスタイルごとの、初期の文字色 */
export const textColor = {
  title: 'label',
  headline: 'label',
  body: 'label',
  subhead: 'secondaryLabel',
  footnote: 'secondaryLabel',
} as const satisfies Record<TypeVariant, keyof Colors>;
