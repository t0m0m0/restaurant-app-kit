// 文字のスタイル。Apple のテキストスタイルに合わせた大きさにする。
// 端末の文字サイズ設定に追従させるため、allowFontScaling は切らない
//
// 色は useColors() で取るので、ここには色の名前だけを置く
//
// 見出し(画面のタイトル、店名、一覧のカードの店名)だけ、Zen Kaku Gothic New の Black を使う。本文は OS の書体のまま。
// 書体のファイルは1ウェイトだけなので fontWeight は付けない(付けると OS が太さを作ったり、OS の書体に戻ったりする)
import { Platform, type TextStyle } from 'react-native';

import type { Colors } from './colors';

/** 見出しの書体の名前。app/_layout.tsx の useFonts で、この名前で読み込む */
export const headingFontName = 'ZenKakuGothicNew_900Black';

export const fonts = {
  /** Web は読み込みが終わるまで OS の書体で出す */
  heading: Platform.select({
    web: `${headingFontName}, system-ui, sans-serif`,
    default: headingFontName,
  }),
} as const;

export const type = {
  title: { fontSize: 22, lineHeight: 30, fontFamily: fonts.heading },
  /** 一覧のカードの店名。見出しと同じ書体で、本文と同じ大きさ */
  cardTitle: { fontSize: 17, lineHeight: 24, fontFamily: fonts.heading },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  /** 区切りの見出し(Material 3 の title-small)。色は tint */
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
  sectionTitle: 'tint',
} as const satisfies Record<TypeVariant, keyof Colors>;
