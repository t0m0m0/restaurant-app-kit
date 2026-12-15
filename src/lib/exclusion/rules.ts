// 除外ルールを作る。id は呼び出し側が決める(純粋関数に保つため)
import type { Shop } from '../shop';

import type { ExclusionRule, KeywordRule, ShopIdRule } from './types';

/** キーワードで外すルール。前後の空白は除き、有効な状態で作る */
export function createKeywordRule(id: string, value: string): KeywordRule {
  return { id, type: 'keyword', value: value.trim(), enabled: true };
}

/** 特定の店を外すルール。ラベルの初期値は追加したときの店名 */
export function createShopIdRule(id: string, shop: Pick<Shop, 'id' | 'name'>): ShopIdRule {
  return { id, type: 'shop_id', value: shop.id, label: shop.name, enabled: true };
}

/** キーワードの入力の検査の結果。value は前後の空白を除いた値 */
export type KeywordCheck =
  | { ok: true; value: string }
  | { ok: false; reason: 'empty' | 'duplicate'; value: string };

/** 入力したキーワードを追加できるか。正規化して空なら empty、同じキーワードがあれば duplicate */
export function checkKeywordInput(
  _input: string,
  _rules: ExclusionRule[],
): KeywordCheck {
  throw new Error('not implemented');
}

/** 同じ内容のルールがなければ末尾に足す。あれば元の一覧をそのまま返す */
export function addRuleOnce(
  _rules: ExclusionRule[],
  _rule: ExclusionRule,
): ExclusionRule[] {
  throw new Error('not implemented');
}

/** チェーン店の除外のオンオフ。ルールは1つだけで、なければオンにするときに newId で作る */
export function setChainEnabled(
  _rules: ExclusionRule[],
  _enabled: boolean,
  _newId: string,
): ExclusionRule[] {
  throw new Error('not implemented');
}
