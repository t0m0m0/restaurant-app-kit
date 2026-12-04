// 除外ルールを作る。id は呼び出し側が決める(純粋関数に保つため)
import type { Shop } from '../shop';

import type { KeywordRule, ShopIdRule } from './types';

/** キーワードで外すルール。前後の空白は除き、有効な状態で作る */
export function createKeywordRule(id: string, value: string): KeywordRule {
  return { id, type: 'keyword', value: value.trim(), enabled: true };
}

/** 特定の店を外すルール。ラベルの初期値は追加したときの店名 */
export function createShopIdRule(id: string, shop: Pick<Shop, 'id' | 'name'>): ShopIdRule {
  return { id, type: 'shop_id', value: shop.id, label: shop.name, enabled: true };
}
