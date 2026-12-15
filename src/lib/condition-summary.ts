// 指定した検索条件を「3,000円以内・和食・個室あり」のような日本語の要約にする(フェーズ13)。
// ホームの「さらに絞り込む」と検索結果の一覧の上で同じ表記にするため、ここだけで作る。純粋関数
import type { SearchFilters } from './search-conditions';

/** マスタのコードと名前。取れていない種類は undefined */
export type MasterNames = Partial<Record<'genre' | 'credit_card' | 'special', Readonly<Record<string, string>>>>;

export type SummaryOptions = {
  /** 予算を要約に含めるか */
  includeBudget: boolean;
  names?: MasterNames;
  /** 出す項目の上限。残りは「ほかN件」にする */
  maxItems?: number;
};

export function summarizeConditions(
  _conditions: { budgetLimit: number | null; filters: SearchFilters },
  _options: SummaryOptions,
): string {
  throw new Error('not implemented');
}
