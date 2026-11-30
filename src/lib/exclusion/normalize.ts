// 除外の判定で文字列を比べる前の正規化

/**
 * 比較用に文字列を正規化する。
 * - NFKC 正規化(全角英数と半角カナをそろえる)
 * - カタカナをひらがなにそろえる
 * - 空白(全角の空白を含む)を除く
 */
export function normalizeText(text: string): string {
  throw new Error('not implemented');
}
