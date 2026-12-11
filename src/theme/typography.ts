// 文字のスタイル。Apple のテキストスタイルに合わせた大きさにする。
// 端末の文字サイズ設定に追従させるため、allowFontScaling は切らない
//
// 色は useColors() で取るので、ここには色の名前だけを置く
//
// 書体はすべて OS の書体(iOS はヒラギノと SF、Android は Noto Sans CJK と Roboto)。書体のファイルは同梱しない。
// 見出しは太さだけで分ける
import type { TextStyle } from 'react-native';

import type { Colors } from './colors';

export const type = {
  title: { fontSize: 22, lineHeight: 30, fontWeight: '700' },
  /** 一覧の店名。本文と同じ大きさの太字。折り返したときに詰まらないよう、行の高さを本文より取る */
  cardTitle: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  /** 区切りの見出し(Material 3 の title-small)。色は本文と同じ。朱は画面の一番大事な1か所にだけ使う */
  sectionTitle: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** 文字のスタイルごとの、初期の文字色 */
export const textColor = {
  title: 'label',
  cardTitle: 'label',
  headline: 'label',
  body: 'label',
  subhead: 'secondaryLabel',
  footnote: 'secondaryLabel',
  sectionTitle: 'label',
} as const satisfies Record<TypeVariant, keyof Colors>;
