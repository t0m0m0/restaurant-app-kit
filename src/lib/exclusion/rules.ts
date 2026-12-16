// 除外ルールを作る。id は呼び出し側が決める(純粋関数に保つため)
import type { Shop } from '../shop';

import { normalizeText } from './normalize';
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
export function checkKeywordInput(input: string, rules: ExclusionRule[]): KeywordCheck {
  const value = input.trim();
  const key = normalizeText(value);
  if (key === '') return { ok: false, reason: 'empty', value: '' };
  const duplicate = rules.some((r) => r.type === 'keyword' && normalizeText(r.value) === key);
  return duplicate ? { ok: false, reason: 'duplicate', value } : { ok: true, value };
}

/** 内容が同じルールか。キーワードは正規化した値、店は店舗ID、チェーン店は種類で比べる */
function sameContent(a: ExclusionRule, b: ExclusionRule): boolean {
  if (a.type === 'keyword' && b.type === 'keyword') {
    return normalizeText(a.value) === normalizeText(b.value);
  }
  if (a.type === 'shop_id' && b.type === 'shop_id') return a.value === b.value;
  return a.type === 'chain' && b.type === 'chain';
}

/** 同じ内容のルールがなければ末尾に足す。あれば元の一覧をそのまま返す */
export function addRuleOnce(rules: ExclusionRule[], rule: ExclusionRule): ExclusionRule[] {
  return rules.some((r) => sameContent(r, rule)) ? rules : [...rules, rule];
}

/** チェーン店の除外のオンオフ。ルールは1つだけで、なければオンにするときに newId で作る */
export function setChainEnabled(
  rules: ExclusionRule[],
  enabled: boolean,
  newId: string,
): ExclusionRule[] {
  const index = rules.findIndex((r) => r.type === 'chain');
  if (index < 0) return enabled ? [...rules, { id: newId, type: 'chain', enabled: true }] : rules;
  if (rules[index].enabled === enabled) return rules;
  return rules.map((r, i) => (i === index ? { ...r, enabled } : r));
}
