// 店名からブランド名を取り出す。React やネットワークに依存しない純粋関数

// 支店名の語: 「新宿東口店」「本店」「2号店」「渋谷支店」のように「店」で終わる語
const BRANCH_WORD = /店$/;
// 末尾の括弧で囲んだ支店名: 「(新宿東口店)」「（本店）」
const BRANCH_IN_PARENS = /\s*[(（]([^()（）]*店)[)）]$/;
// 支店名の前に付く、駅や出口を表す語: 「新宿東口」「渋谷駅前」「品川駅」「新宿三丁目」
const STATION_WORD = /(口|駅|駅前|丁目)$/;

/**
 * 店名の末尾にある支店名(〇〇店、〇〇本店など)を除いて、ブランド名を返す。
 * 支店名がなければ店名をそのまま返す(前後の空白は除き、空白は半角1つにそろえる)
 *
 * - 支店名と見なすのは、空白で区切った最後の語か、末尾の括弧の中身が「店」で終わるときだけ。
 *   「中華料理店」のように区切りのない「〇〇店」は、店名の一部か支店名か区別できないので切らない
 * - 支店名を除いたあと、末尾に駅や出口を表す語(〜口、〜駅、〜駅前、〜丁目)が残っていれば、続くかぎりそれも除く。
 *   「新宿東口 〇〇ロード店」のように支店名が2語に分かれる店名のため。「池袋」のような地名だけの語は残す
 * - 除くと何も残らないときは切らない
 */
export function extractBrand(name: string): string {
  const text = name.replace(/\s+/g, ' ').trim();

  const parens = BRANCH_IN_PARENS.exec(text);
  if (parens) {
    const rest = text.slice(0, parens.index).trim();
    if (rest !== '') return withoutStationWords(rest.split(' '));
  }

  const words = text.split(' ');
  if (words.length >= 2 && BRANCH_WORD.test(words[words.length - 1])) {
    return withoutStationWords(words.slice(0, -1));
  }
  return text;
}

/** 末尾の、駅や出口を表す語を除いてつなぐ。少なくとも1語は残す */
function withoutStationWords(words: string[]): string {
  let end = words.length;
  while (end > 1 && STATION_WORD.test(words[end - 1])) end--;
  return words.slice(0, end).join(' ');
}
