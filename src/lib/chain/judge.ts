// チェーン判定。辞書とユーザーの訂正から、ブランドがチェーンかどうかを決める。
// React やネットワークに依存しない純粋関数
import { normalizeText } from '../exclusion/normalize';
import type { ExclusionContext } from '../exclusion/types';
import type { Shop } from '../shop';

import { extractBrand } from './brand';

/** 判定に使う、端末とアプリが持っている情報。キーはどれも brandKey で正規化したブランド名 */
export type ChainKnowledge = {
  /** 同梱のブランド辞書 */
  dictionary: ReadonlySet<string>;
  /** ユーザーが「検索結果に表示する」と訂正したブランド */
  notChain: ReadonlySet<string>;
};

export type ChainJudgement =
  /** ユーザーが「検索結果に表示する」と訂正した */
  | { isChain: false; reason: 'corrected' }
  /** 同梱の辞書に一致した */
  | { isChain: true; reason: 'dictionary' }
  /** 辞書になく、訂正もない。チェーンとは見なさない */
  | { isChain: false; reason: 'none' };

/** ブランド名を比べるためのキー。表記の揺れ(全角半角、ひらがなカタカナ、空白)をそろえる */
export function brandKey(brand: string): string {
  return normalizeText(brand);
}

/** 辞書のブランド名の一覧を、brandKey の集合にする */
export function createBrandDictionary(names: readonly string[]): ReadonlySet<string> {
  return new Set(names.map(brandKey).filter((key) => key !== ''));
}

/**
 * ブランド名が辞書に一致するか。空白で区切った先頭の1語、2語…とつないだもののどれかが辞書にあれば一致する。
 * 「プロント イルバール」は「プロント」に一致する。語の途中では切らないので、「ガストロノミア」は「ガスト」に一致しない
 */
function inDictionary(brand: string, dictionary: ReadonlySet<string>): boolean {
  const words = brand.trim().split(/\s+/);
  for (let n = 1; n <= words.length; n++) {
    if (dictionary.has(brandKey(words.slice(0, n).join(' ')))) return true;
  }
  return false;
}

/** ブランドがチェーンかどうか。ユーザーの訂正、辞書(空白区切りの前方一致)の順に見る */
export function judgeBrand(brand: string, knowledge: ChainKnowledge): ChainJudgement {
  const key = brandKey(brand);
  if (knowledge.notChain.has(key)) return { isChain: false, reason: 'corrected' };
  if (inDictionary(brand, knowledge.dictionary)) return { isChain: true, reason: 'dictionary' };
  return { isChain: false, reason: 'none' };
}

/** 店がチェーンかどうか。店名からブランド名を取り出して judgeBrand で決める */
export function judgeShop(shop: Pick<Shop, 'name'>, knowledge: ChainKnowledge): ChainJudgement {
  return judgeBrand(extractBrand(shop.name), knowledge);
}

/** applyExclusions の chain ルールに渡す判定関数 */
export function createIsChain(knowledge: ChainKnowledge): NonNullable<ExclusionContext['isChain']> {
  return (shop) => judgeShop(shop, knowledge).isChain;
}
