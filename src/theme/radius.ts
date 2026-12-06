// 角丸のトークン。角丸を付けるときは borderCurve: 'continuous' と組み合わせる
export const radius = {
  sm: 8,
  md: 12,
  /** カード、グループ化したリストの面(Material 3 の corner-large) */
  lg: 16,
  /** チップ、ボタンなどの丸い端 */
  full: 9999,
} as const;
