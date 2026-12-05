// 除外ルールの表示用の文字列。ルールはユーザーが入力したものなので、そのまま見せる
import type { ChainJudgement } from '@/lib/chain';
import type { ExclusionRule } from '@/lib/exclusion';

/** ルールを1行で表す */
export function ruleTitle(rule: ExclusionRule): string {
  switch (rule.type) {
    case 'keyword':
      return `「${rule.value}」を含む`;
    case 'shop_id':
      return rule.label || '名前のない店';
    case 'chain':
      return 'チェーン店';
  }
}

/** ルールの種類 */
export function ruleKind(rule: ExclusionRule): string {
  switch (rule.type) {
    case 'keyword':
      return 'キーワード';
    case 'shop_id':
      return '除外した店';
    case 'chain':
      return 'チェーン';
  }
}

/** チェーン除外のルールの中身の要約 */
export function chainRuleSummary(rule: Extract<ExclusionRule, { type: 'chain' }>): string {
  return `辞書のブランドと、全国に${rule.threshold}店以上あるブランド`;
}

/** チェーンの判定の理由。除外の内訳で、店ごとに出す */
export function chainReason(judgement: ChainJudgement): string | undefined {
  switch (judgement.reason) {
    case 'dictionary':
      return 'チェーン店の一覧にあります';
    case 'count':
      return `全国に${judgement.count.toLocaleString('ja-JP')}店あります`;
    default:
      return undefined;
  }
}
