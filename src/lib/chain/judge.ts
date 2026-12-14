// チェーン判定。辞書とユーザーの訂正から、ブランドがチェーンかどうかを決める。
// React やネットワークに依存しない純粋関数
import { normalizeText } from '../exclusion/normalize';
import type { ExclusionContext } from '../exclusion/types';
import type { Shop } from '../shop';

import { extractBrand } from './brand';

/** 別名のリストの1項目。names はどれも brand(辞書のブランド)にまとめる */
export type BrandAlias = { brand: string; names: readonly string[] };

/**
 * ブランド辞書。has で引けるのは辞書のブランドの brandKey だけ(別名は入らない)。
 * aliases は、別名の brandKey から、まとめた先のブランドの brandKey を引く
 */
export type BrandDictionary = ReadonlySet<string> & { readonly aliases?: ReadonlyMap<string, string> };

/** 判定に使う、端末とアプリが持っている情報。キーはどれも brandKey で正規化したブランド名 */
export type ChainKnowledge = {
  /** 同梱のブランド辞書 */
  dictionary: BrandDictionary;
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

/**
 * 辞書のブランド名の一覧を、brandKey の集合にする。
 * aliases(別名のリスト)は、まとめた先が辞書にあるものだけを使う。別名は集合に入れず、aliases で引けるようにする。
 * 辞書のリストにある名前も、別名にすれば集合から外す(辞書の名前を別名で直すため)
 */
export function createBrandDictionary(names: readonly string[], aliases: readonly BrandAlias[] = []): BrandDictionary {
  const aliasKeys = new Set(aliases.flatMap((a) => a.names.map(brandKey)));
  const keys = new Set(names.map(brandKey).filter((key) => key !== '' && !aliasKeys.has(key)));
  const map = new Map<string, string>();
  for (const alias of aliases) {
    const brand = brandKey(alias.brand);
    if (!keys.has(brand)) continue;
    for (const name of alias.names) {
      const key = brandKey(name);
      if (key !== '' && key !== brand) map.set(key, brand);
    }
  }
  return Object.assign(keys, { aliases: map });
}

/** キーが辞書のブランドか、その別名なら、まとめた先のブランドのキーを返す。どちらでもなければ undefined */
function resolveBrand(key: string, dictionary: BrandDictionary): string | undefined {
  if (dictionary.has(key)) return key;
  const brand = dictionary.aliases?.get(key);
  return brand !== undefined && dictionary.has(brand) ? brand : undefined;
}

/** ブランド名を空白で区切り、先頭から1語、2語…とつないだもののキー。短い順 */
function prefixKeys(brand: string): string[] {
  const words = brand.trim().split(/\s+/);
  return words.map((_, i) => brandKey(words.slice(0, i + 1).join(' ')));
}

/**
 * ブランド名が辞書に一致するか。空白で区切った先頭の1語、2語…とつないだもののどれかが辞書のブランドか別名なら一致する。
 * 「プロント イルバール」は「プロント」に一致する。語の途中では切らないので、「ガストロノミア」は「ガスト」に一致しない
 */
function inDictionary(brand: string, dictionary: BrandDictionary): boolean {
  return prefixKeys(brand).some((key) => resolveBrand(key, dictionary) !== undefined);
}

/**
 * ユーザーが訂正したブランドか。名前そのものの訂正に加えて、辞書に一致する先頭の語(空白区切りの前方一致)の訂正も効く。
 * 辞書のブランドをオフにすると、「プロント イルバール」のように、それに前方一致する名前も外れなくなる。
 * 辞書に「IKEA」と「IKEA Bistro」のように長さの違うブランドがあるときは、いちばん長く一致するブランドの設定で決める
 * (一覧のスイッチと判定を合わせるため)。
 * 一致したのが別名なら、まとめた先のブランドの訂正と、その別名の形の訂正のどちらでも効く
 */
function isCorrected(brand: string, knowledge: ChainKnowledge): boolean {
  if (knowledge.notChain.has(brandKey(brand))) return true;
  for (const key of prefixKeys(brand).reverse()) {
    const resolved = resolveBrand(key, knowledge.dictionary);
    if (resolved !== undefined) return knowledge.notChain.has(key) || knowledge.notChain.has(resolved);
  }
  return false;
}

/** ブランドがチェーンかどうか。ユーザーの訂正、辞書(空白区切りの前方一致)の順に見る */
export function judgeBrand(brand: string, knowledge: ChainKnowledge): ChainJudgement {
  if (isCorrected(brand, knowledge)) return { isChain: false, reason: 'corrected' };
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
