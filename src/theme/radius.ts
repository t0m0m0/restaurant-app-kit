// 角丸のトークン。角丸を付けるときは borderCurve: 'continuous' と組み合わせる
export const radius = {
  /** 札、チップ、写真 */
  sm: 4,
  /** ボタン、欄、まとまりの面 */
  md: 6,
  /** シートの上の角 */
  lg: 12,
  /** スイッチなどの丸い端 */
  full: 9999,
} as const;
