// 除外ルールの型。React やネットワークに依存しない
import type { Shop } from '../shop';

/** keyword_group が判定に使う店のフィールド */
export type KeywordField = 'name' | 'catch' | 'genre.catch' | 'genre.name';

/** keyword_group で選べるフィールドの一覧。新しく作るグループの初期値は全部 */
export const KEYWORD_FIELDS: readonly KeywordField[] = ['name', 'catch', 'genre.catch', 'genre.name'];

/** 店名、お店キャッチ、ジャンルのキャッチ、ジャンル名のどれかにキーワードを含む店を除外する */
export type KeywordRule = { id: string; type: 'keyword'; value: string; enabled: boolean };

/** 店名に文字列を含む店を除外する */
export type NameContainsRule = { id: string; type: 'name_contains'; value: string; enabled: boolean };

/** 特定の店を除外する。保存するのは店舗IDとユーザーが付けたラベルだけ */
export type ShopIdRule = { id: string; type: 'shop_id'; value: string; label: string; enabled: boolean };

/** ユーザーが作ったキーワードの束で除外する */
export type KeywordGroupRule = {
  id: string;
  type: 'keyword_group';
  name: string;
  words: string[];
  fields: KeywordField[];
  enabled: boolean;
};

/** チェーン店を除外する(判定はフェーズ3) */
export type ChainRule = { id: string; type: 'chain'; threshold: number; enabled: boolean };

export type ExclusionRule = KeywordRule | NameContainsRule | ShopIdRule | KeywordGroupRule | ChainRule;

/**
 * ルールの判定に要る、店舗データの外の情報。
 * - isChain: チェーン判定(フェーズ3)。渡さなければ chain ルールでは何も外さない
 */
export type ExclusionContext = {
  isChain?: (shop: Shop, threshold: number) => boolean;
};

export type ExcludedShop = { shop: Shop; ruleIds: string[] };

export type ExclusionResult = {
  kept: Shop[];
  excluded: ExcludedShop[];
};
