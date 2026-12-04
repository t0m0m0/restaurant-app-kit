// 除外ルールを作る。id は呼び出し側が決める(純粋関数に保つため)
import type { Shop } from '../shop';

import { KEYWORD_FIELDS, type KeywordGroupRule, type KeywordRule, type NameContainsRule, type ShopIdRule } from './types';

/** キーワードで外すルール。有効な状態で作る */
export function createKeywordRule(_id: string, _value: string): KeywordRule {
  throw new Error('not implemented');
}

/** 店名に文字列を含む店を外すルール。有効な状態で作る */
export function createNameContainsRule(id: string, value: string): NameContainsRule {
  return { id, type: 'name_contains', value: value.trim(), enabled: true };
}

/** 特定の店を外すルール。ラベルの初期値は追加したときの店名 */
export function createShopIdRule(id: string, shop: Pick<Shop, 'id' | 'name'>): ShopIdRule {
  return { id, type: 'shop_id', value: shop.id, label: shop.name, enabled: true };
}

/** キーワードグループ。判定するフィールドの初期値は4つ全部。有効な状態で作る */
export function createKeywordGroupRule(id: string, name: string, words: string[] = []): KeywordGroupRule {
  return {
    id,
    type: 'keyword_group',
    name,
    words: [...words],
    fields: [...KEYWORD_FIELDS],
    enabled: true,
  };
}
