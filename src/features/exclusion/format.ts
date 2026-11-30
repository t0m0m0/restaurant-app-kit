// 除外ルールの表示用の文字列。ルールはユーザーが入力したものなので、そのまま見せる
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
