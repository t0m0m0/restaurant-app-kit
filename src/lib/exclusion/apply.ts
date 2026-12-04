// 除外ルールの適用
import type { Shop } from '../shop';

import { normalizeText } from './normalize';
import type { ExcludedShop, ExclusionContext, ExclusionResult, ExclusionRule } from './types';

type Matcher = (shop: Shop) => boolean;

/** keyword が見る店のフィールド。店名、お店キャッチ、ジャンルのキャッチ、ジャンル名 */
function keywordTargets(shop: Shop): (string | undefined)[] {
  return [shop.name, shop.catch, shop.genre.catch, shop.genre.name];
}

const never: Matcher = () => false;

/** ルールを、店に当たるかどうかを返す関数にする。文字列の正規化はここで1回だけ行う */
function matcherOf(rule: ExclusionRule, ctx: ExclusionContext): Matcher {
  switch (rule.type) {
    case 'keyword': {
      const value = normalizeText(rule.value);
      if (value === '') return never;
      return (shop) =>
        keywordTargets(shop).some((text) => !!text && normalizeText(text).includes(value));
    }
    case 'shop_id':
      return (shop) => shop.id === rule.value;
    case 'chain': {
      const { isChain } = ctx;
      if (!isChain) return never;
      return (shop) => isChain(shop, rule.threshold);
    }
  }
}

/**
 * 店ごとに、除外されたかどうかと、どのルールで除外されたかを返す。
 * - 無効なルール(enabled: false)は使わない
 * - 1つの店が複数のルールに当たったときは、当たったルールの id をルールの順にすべて返す
 * - kept と excluded は、受け取った店の順を保つ
 */
export function applyExclusions(
  shops: Shop[],
  rules: ExclusionRule[],
  ctx: ExclusionContext = {},
): ExclusionResult {
  const matchers = rules
    .filter((rule) => rule.enabled)
    .map((rule) => ({ id: rule.id, matches: matcherOf(rule, ctx) }));

  const kept: Shop[] = [];
  const excluded: ExcludedShop[] = [];
  for (const shop of shops) {
    const ruleIds = matchers.filter((m) => m.matches(shop)).map((m) => m.id);
    if (ruleIds.length > 0) {
      excluded.push({ shop, ruleIds });
    } else {
      kept.push(shop);
    }
  }
  return { kept, excluded };
}
