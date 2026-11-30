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
