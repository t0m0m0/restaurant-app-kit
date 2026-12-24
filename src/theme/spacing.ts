// 余白のトークン。4pt グリッド
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/** タップできる要素の最小の高さ。iOS の 44pt と Android の 48dp の大きいほうに合わせる */
export const minTouchSize = 48;

/**
 * 文字の幅で見た画面幅(width / fontScale)がこれより狭いと、横に並べていた要素を縦に積む。
 * 文字サイズを大きくしたときに、1行に数文字しか入らなくなるのを防ぐ
 */
export const stackBelowWidth = 280;

/**
 * 広い画面(タブレット、パソコンのブラウザ)での、内容の最大の幅。
 * 1行が長すぎると読みにくく、ボタンも間延びするので、これより広い画面では中央に寄せる
 */
export const readableWidth = 720;

/** 広い画面の作りでの、内容の最大の幅 */
export const wideReadableWidth = 1240;

/** 広い画面の検索結果で、左に置く条件と除外の幅 */
export const sidebarWidth = 336;

/** 文字の幅で見た画面幅(width / fontScale)がこれ以上なら、広い画面の作りにする(layout.ts の useWideLayout) */
export const twoColumnMinWidth = 960;

/**
 * 内容を readableWidth までにして中央に置く。ScrollView や FlatList の contentContainerStyle に混ぜる。
 * スマホの幅では何も変わらない
 */
export const readableContent = {
  width: '100%',
  maxWidth: readableWidth,
  alignSelf: 'center',
} as const;
