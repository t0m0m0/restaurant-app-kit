// 文字のスタイル。Apple のテキストスタイルに合わせた大きさにする。
// 端末の文字サイズ設定に追従させるため、allowFontScaling は切らない
//
// 色は useColors() で取るので、ここには色の名前だけを置く
//
// 書体は Noto Sans JP(fonts.ts)。太さは同梱している 400 と 700 だけを使い、大きさと太さで強弱をつける
import type { TextStyle } from 'react-native';

import type { Colors } from './colors';
import { fontFamily } from './fonts';

export const type = {
  /** ホームのロゴ */
  logo: { fontFamily, fontSize: 32, lineHeight: 42, fontWeight: '700', letterSpacing: 1.3 },
  /** 店舗詳細の店名、広い画面の検索結果の題名 */
  title: { fontFamily, fontSize: 26, lineHeight: 34, fontWeight: '700' },
  /** 区画の見出し(「今回の条件」「いつも除外するお店」)、シートの題名 */
  heading: { fontFamily, fontSize: 20, lineHeight: 28, fontWeight: '700' },
  /** 検索結果の候補の件数 */
  count: { fontFamily, fontSize: 30, lineHeight: 40, fontWeight: '700' },
  /** 一覧の店名、除外の区画の項目名 */
  cardTitle: { fontFamily, fontSize: 18, lineHeight: 26, fontWeight: '700' },
  headline: { fontFamily, fontSize: 16, lineHeight: 24, fontWeight: '700' },
  body: { fontFamily, fontSize: 16, lineHeight: 24, fontWeight: '400' },
  subhead: { fontFamily, fontSize: 15, lineHeight: 22, fontWeight: '400' },
  footnote: { fontFamily, fontSize: 13, lineHeight: 18, fontWeight: '400' },
  /** 欄の左の項目名 */
  fieldLabel: { fontFamily, fontSize: 14, lineHeight: 20, fontWeight: '400' },
  /** 選択の画面と案内の画面の、まとまりの見出し */
  sectionTitle: { fontFamily, fontSize: 14, lineHeight: 20, fontWeight: '700' },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** 文字のスタイルごとの、初期の文字色 */
export const textColor = {
  logo: 'brand',
  title: 'label',
  heading: 'label',
  count: 'tint',
  cardTitle: 'label',
  headline: 'label',
  body: 'label',
  subhead: 'secondaryLabel',
  footnote: 'secondaryLabel',
  fieldLabel: 'secondaryLabel',
  sectionTitle: 'label',
} as const satisfies Record<TypeVariant, keyof Colors>;
