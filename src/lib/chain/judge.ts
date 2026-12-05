// チェーン判定。辞書、ブランド名での件数、ユーザーの訂正から、ブランドがチェーンかどうかを決める。
// React やネットワークに依存しない純粋関数。件数の取得は呼び出し側が行う
import { normalizeText } from '../exclusion/normalize';
import type { ExclusionContext } from '../exclusion/types';
import type { Shop } from '../shop';

import { extractBrand } from './brand';

/** 件数確認は1回の検索につき最大10ブランドまで */
export const MAX_BRANDS_PER_SEARCH = 10;

/** チェーン判定のしきい値の初期値 */
export const DEFAULT_CHAIN_THRESHOLD = 5;

/** 判定に使う、端末とアプリが持っている情報。キーはどれも brandKey で正規化したブランド名 */
export type ChainKnowledge = {
  /** 同梱のブランド辞書 */
  dictionary: ReadonlySet<string>;
  /** ブランド名で検索したときの総件数(results_available) */
  counts: ReadonlyMap<string, number>;
  /** ユーザーが「検索結果に表示する」と訂正したブランド */
  notChain: ReadonlySet<string>;
};

export type ChainJudgement =
  /** ユーザーが「検索結果に表示する」と訂正した */
  | { isChain: false; reason: 'corrected' }
  /** 同梱の辞書に一致した */
  | { isChain: true; reason: 'dictionary' }
  /** 件数としきい値で決めた */
  | { isChain: boolean; reason: 'count'; count: number }
  /** まだ件数を確かめていない。チェーンとは見なさない */
  | { isChain: false; reason: 'unchecked' };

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

/**
 * ユーザーが訂正したブランドか。名前そのものの訂正に加えて、辞書に一致する先頭の語(空白区切りの前方一致)の訂正も効く。
 * 辞書のブランドをオフにすると、「プロント イルバール」のように、それに前方一致する名前も外れなくなる。
 * 辞書に「IKEA」と「IKEA Bistro」のように長さの違うブランドがあるときは、いちばん長く一致するブランドの設定で決める
 * (一覧のスイッチと判定を合わせるため)
 */
function isCorrected(brand: string, knowledge: ChainKnowledge): boolean {
  if (knowledge.notChain.has(brandKey(brand))) return true;
  const words = brand.trim().split(/\s+/);
  for (let n = words.length - 1; n >= 1; n--) {
    const key = brandKey(words.slice(0, n).join(' '));
    if (knowledge.dictionary.has(key)) return knowledge.notChain.has(key);
  }
  return false;
}

/** ブランドがチェーンかどうか。ユーザーの訂正、辞書(空白区切りの前方一致)、件数の順に見る */
export function judgeBrand(brand: string, threshold: number, knowledge: ChainKnowledge): ChainJudgement {
  const key = brandKey(brand);
  if (isCorrected(brand, knowledge)) return { isChain: false, reason: 'corrected' };
  if (inDictionary(brand, knowledge.dictionary)) return { isChain: true, reason: 'dictionary' };
  const count = knowledge.counts.get(key);
  if (count !== undefined) return { isChain: count >= threshold, reason: 'count', count };
  return { isChain: false, reason: 'unchecked' };
}

/** 店がチェーンかどうか。店名からブランド名を取り出して judgeBrand で決める */
export function judgeShop(shop: Pick<Shop, 'name'>, threshold: number, knowledge: ChainKnowledge): ChainJudgement {
  return judgeBrand(extractBrand(shop.name), threshold, knowledge);
}

/** applyExclusions の chain ルールに渡す判定関数 */
export function createIsChain(knowledge: ChainKnowledge): NonNullable<ExclusionContext['isChain']> {
  return (shop, threshold) => judgeShop(shop, threshold, knowledge).isChain;
}

export type BrandsToCountOptions = {
  /** この検索ですでに件数確認を頼んだブランド(brandKey)。上限の数に含める */
  alreadyRequested?: ReadonlySet<string>;
  /** 1回の検索で件数確認するブランドの上限。初期値は MAX_BRANDS_PER_SEARCH */
  limit?: number;
};

/**
 * 件数確認が要るブランド名を返す。
 * 辞書に一致する(空白区切りの前方一致)、件数がわかっている、ユーザーが訂正した、この検索で頼んだ、のどれかなら除く。
 * 多くの店に出てくるブランドを先に、同じ数なら先に出てきたブランドを先にする。
 * 返すのは、最初に出てきた店から取り出したブランド名(表示と問い合わせに使う)
 */
export function brandsToCount(
  shops: readonly Pick<Shop, 'name'>[],
  knowledge: ChainKnowledge,
  options: BrandsToCountOptions = {},
): string[] {
  const alreadyRequested = options.alreadyRequested ?? new Set<string>();
  const remaining = (options.limit ?? MAX_BRANDS_PER_SEARCH) - alreadyRequested.size;
  if (remaining <= 0) return [];

  // ブランドごとに、最初に出てきた表記と、出てきた店の数を数える。Map は入れた順を保つ
  const candidates = new Map<string, { brand: string; shops: number }>();
  for (const shop of shops) {
    const brand = extractBrand(shop.name);
    const key = brandKey(brand);
    if (key === '') continue;
    const seen = candidates.get(key);
    if (seen) {
      seen.shops++;
    } else if (
      !alreadyRequested.has(key) &&
      !knowledge.notChain.has(key) &&
      !inDictionary(brand, knowledge.dictionary) &&
      !knowledge.counts.has(key)
    ) {
      candidates.set(key, { brand, shops: 1 });
    }
  }

  // sort は安定なので、同じ数なら先に出てきた順のまま
  return [...candidates.values()]
    .sort((a, b) => b.shops - a.shops)
    .slice(0, remaining)
    .map((c) => c.brand);
}
