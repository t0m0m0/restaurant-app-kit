// チェーン判定。辞書、ブランド名での件数、ユーザーの訂正から、ブランドがチェーンかどうかを決める。
// React やネットワークに依存しない純粋関数。件数の取得は呼び出し側が行う
import type { ExclusionContext } from '../exclusion/types';
import type { Shop } from '../shop';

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
  /** ユーザーが「チェーンではない」と訂正したブランド */
  notChain: ReadonlySet<string>;
};

export type ChainJudgement =
  /** ユーザーが「チェーンではない」と訂正した */
  | { isChain: false; reason: 'corrected' }
  /** 同梱の辞書に一致した */
  | { isChain: true; reason: 'dictionary' }
  /** 件数としきい値で決めた */
  | { isChain: boolean; reason: 'count'; count: number }
  /** まだ件数を確かめていない。チェーンとは見なさない */
  | { isChain: false; reason: 'unchecked' };

/** ブランド名を比べるためのキー。表記の揺れ(全角半角、ひらがなカタカナ、空白)をそろえる */
export function brandKey(brand: string): string {
  void brand;
  throw new Error('not implemented');
}

/** 辞書のブランド名の一覧を、brandKey の集合にする */
export function createBrandDictionary(names: readonly string[]): ReadonlySet<string> {
  void names;
  throw new Error('not implemented');
}

/** ブランドがチェーンかどうか。ユーザーの訂正、辞書、件数の順に見る */
export function judgeBrand(brand: string, threshold: number, knowledge: ChainKnowledge): ChainJudgement {
  void brand;
  void threshold;
  void knowledge;
  throw new Error('not implemented');
}

/** 店がチェーンかどうか。店名からブランド名を取り出して judgeBrand で決める */
export function judgeShop(shop: Pick<Shop, 'name'>, threshold: number, knowledge: ChainKnowledge): ChainJudgement {
  void shop;
  void threshold;
  void knowledge;
  throw new Error('not implemented');
}

/** applyExclusions の chain ルールに渡す判定関数 */
export function createIsChain(knowledge: ChainKnowledge): NonNullable<ExclusionContext['isChain']> {
  void knowledge;
  throw new Error('not implemented');
}

export type BrandsToCountOptions = {
  /** この検索ですでに件数確認を頼んだブランド(brandKey)。上限の数に含める */
  alreadyRequested?: ReadonlySet<string>;
  /** 1回の検索で件数確認するブランドの上限。初期値は MAX_BRANDS_PER_SEARCH */
  limit?: number;
};

/**
 * 件数確認が要るブランド名を返す。
 * 辞書に一致する、件数がわかっている、ユーザーが訂正した、この検索で頼んだ、のどれかなら除く。
 * 多くの店に出てくるブランドを先に、同じ数なら先に出てきたブランドを先にする。
 * 返すのは、最初に出てきた店から取り出したブランド名(表示と問い合わせに使う)
 */
export function brandsToCount(
  shops: readonly Pick<Shop, 'name'>[],
  knowledge: ChainKnowledge,
  options: BrandsToCountOptions = {},
): string[] {
  void shops;
  void knowledge;
  void options;
  throw new Error('not implemented');
}
