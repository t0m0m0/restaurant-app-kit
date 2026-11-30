// 除外の判定で文字列を比べる前の正規化

// カタカナ(ァ U+30A1 〜 ヶ U+30F6)は、同じ音のひらがなと U+60 離れている
const KATAKANA = /[ァ-ヶ]/g;
const KANA_OFFSET = 0x60;

/**
 * 比較用に文字列を正規化する。
 * - NFKC 正規化(全角英数と半角カナをそろえる)
 * - カタカナをひらがなにそろえる
 * - 空白(全角の空白を含む)を除く
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(KATAKANA, (ch) => String.fromCharCode(ch.charCodeAt(0) - KANA_OFFSET))
    .replace(/\s+/g, '');
}
