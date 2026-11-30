// 除外ルールを作る。id は呼び出し側が決める(純粋関数に保つため)
import type { Shop } from '../shop';

import type { KeywordGroupRule, NameContainsRule, ShopIdRule } from './types';

/** 店名に文字列を含む店を外すルール。有効な状態で作る */
export function createNameContainsRule(id: string, value: string): NameContainsRule {
  throw new Error('not implemented');
}

/** 特定の店を外すルール。ラベルの初期値は追加したときの店名 */
export function createShopIdRule(id: string, shop: Pick<Shop, 'id' | 'name'>): ShopIdRule {
  throw new Error('not implemented');
}

/** キーワードグループ。判定するフィールドの初期値は4つ全部。有効な状態で作る */
export function createKeywordGroupRule(id: string, name: string, words: string[] = []): KeywordGroupRule {
  throw new Error('not implemented');
}
