// 除外の判定で文字列を比べる前の正規化
//
// String.prototype.normalize('NFKC') は、アプリの JS エンジン(Hermes)では半角カナや全角英数を
// 変換しないことがある(シミュレーターで、半角カナのルールが全角カナの店名に当たらなかった)。
// そのため、比較に要る変換(全角英数を半角に、半角カナを全角に)は自前で行い、
// normalize('NFKC') はそのあとに、効く環境でだけ効く追加の正規化として呼ぶ

// 全角の英数字と記号(！ U+FF01 〜 ～ U+FF5E)は、半角と U+FEE0 離れている
const FULLWIDTH_ASCII = /[！-～]/g;
const FULLWIDTH_OFFSET = 0xfee0;

// 半角カナ(ｦ U+FF66 〜 ﾝ U+FF9D)と、それに対応する全角カナ
const HALFWIDTH_KANA_START = 0xff66;
const FULLWIDTH_KANA =
  'ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン';
const HALFWIDTH_DAKUTEN = 'ﾞ'; // ﾞ
const HALFWIDTH_HANDAKUTEN = 'ﾟ'; // ﾟ
// 濁点が付くと1つ後ろ、半濁点が付くと2つ後ろの文字になる全角カナ
const TAKES_DAKUTEN = 'カキクケコサシスセソタチツテトハヒフヘホ';
const TAKES_HANDAKUTEN = 'ハヒフヘホ';

/** 半角カナを全角カナにする。後ろの濁点・半濁点は前の文字と合わせて1文字にする */
function widenHalfwidthKana(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const index = code - HALFWIDTH_KANA_START;
    if (index < 0 || index >= FULLWIDTH_KANA.length) {
      out += text[i];
      continue;
    }
    const kana = FULLWIDTH_KANA[index];
    const next = text[i + 1];
    if (next === HALFWIDTH_DAKUTEN && kana === 'ウ') {
      out += 'ヴ';
      i++;
    } else if (next === HALFWIDTH_DAKUTEN && TAKES_DAKUTEN.includes(kana)) {
      out += String.fromCharCode(kana.charCodeAt(0) + 1);
      i++;
    } else if (next === HALFWIDTH_HANDAKUTEN && TAKES_HANDAKUTEN.includes(kana)) {
      out += String.fromCharCode(kana.charCodeAt(0) + 2);
      i++;
    } else {
      out += kana;
    }
  }
  return out;
}

// カタカナ(ァ U+30A1 〜 ヶ U+30F6)は、同じ音のひらがなと U+60 離れている
const KATAKANA = /[ァ-ヶ]/g;
const KANA_OFFSET = 0x60;

/**
 * 比較用に文字列を正規化する。
 * - 全角英数を半角に、半角カナを全角にそろえる(NFKC 相当)
 * - カタカナをひらがなにそろえる
 * - 空白(全角の空白を含む)を除く
 */
export function normalizeText(text: string): string {
  return widenHalfwidthKana(
    text.replace(FULLWIDTH_ASCII, (ch) => String.fromCharCode(ch.charCodeAt(0) - FULLWIDTH_OFFSET)),
  )
    .normalize('NFKC')
    .replace(KATAKANA, (ch) => String.fromCharCode(ch.charCodeAt(0) - KANA_OFFSET))
    .replace(/\s+/g, '');
}
