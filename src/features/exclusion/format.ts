// 除外ルールの表示用の文字列。ルールはユーザーが入力したものなので、そのまま見せる
import type { ChainJudgement } from '@/lib/chain';
import type { ExclusionRule, KeywordField } from '@/lib/exclusion';

export const FIELD_LABELS: Record<KeywordField, string> = {
  name: '店名',
  catch: 'お店キャッチ',
  'genre.catch': 'ジャンルのキャッチ',
  'genre.name': 'ジャンル名',
};

/** ルールを1行で表す */
export function ruleTitle(rule: ExclusionRule): string {
  switch (rule.type) {
    case 'keyword':
      return rule.value;
    case 'name_contains':
      return `店名に「${rule.value}」を含む`;
    case 'shop_id':
      return rule.label || '名前のない店';
    case 'keyword_group':
      return rule.name || '名前のないグループ';
    case 'chain':
      return 'チェーン店';
  }
}

/** ルールの種類 */
export function ruleKind(rule: ExclusionRule): string {
  switch (rule.type) {
    case 'keyword':
      return 'キーワード';
    case 'name_contains':
      return '店名';
    case 'shop_id':
      return '除外した店';
    case 'keyword_group':
      return 'キーワードグループ';
    case 'chain':
      return 'チェーン';
  }
}

/** キーワードグループの中身の要約 */
export function keywordGroupSummary(
  rule: Extract<ExclusionRule, { type: 'keyword_group' }>,
): string {
  const words = rule.words.length > 0 ? rule.words.join('、') : '単語なし';
  return words;
}

/** チェーン除外のルールの中身の要約 */
export function chainRuleSummary(rule: Extract<ExclusionRule, { type: 'chain' }>): string {
  return `辞書のブランドと、全国に${rule.threshold}店以上あるブランド`;
}

/** チェーンの判定の理由。除外の内訳で、店ごとに出す */
export function chainReason(judgement: ChainJudgement): string | undefined {
  switch (judgement.reason) {
    case 'dictionary':
      return 'ブランド辞書にあります';
    case 'count':
      return `全国に${judgement.count.toLocaleString('ja-JP')}店あります`;
    default:
      return undefined;
  }
}
