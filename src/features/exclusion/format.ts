// 除外ルールの表示用の文字列。ルールはユーザーが入力したものなので、そのまま見せる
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

/** 店が除外された理由としての言い方。除外した店の行と、店舗詳細で使う */
export function ruleReason(rule: ExclusionRule): string {
  switch (rule.type) {
    case 'keyword':
      return ruleTitle(rule);
    case 'shop_id':
      return '個別に除外';
    case 'chain':
      return 'チェーン店';
  }
}

/** 当たったルールの id から、理由の一覧を作る。ルールの順に並べる */
export function exclusionReasons(ruleIds: readonly string[], rules: readonly ExclusionRule[]): string[] {
  return rules.filter((rule) => ruleIds.includes(rule.id)).map(ruleReason);
}
