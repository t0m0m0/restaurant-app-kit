// 指定した検索条件を「3,000円以内・和食・個室あり」のような日本語の要約にする(フェーズ13)。
// ホームの「さらに絞り込む」と検索結果の一覧の上で同じ表記にするため、ここだけで作る。純粋関数
import { SEARCH_FLAGS, type SearchFilters } from './search-conditions';

type MasterKind = 'genre' | 'credit_card' | 'special';

/** マスタのコードと名前。取れていない種類は undefined */
export type MasterNames = Partial<Record<MasterKind, Readonly<Record<string, string>>>>;

export type SummaryOptions = {
  /** 予算を要約に含めるか */
  includeBudget: boolean;
  names?: MasterNames;
  /** 出す項目の上限。残りは「ほかN件」にする */
  maxItems?: number;
};

/** 要約に出すキーワードの長さ。長いときは表示だけ切る */
const KEYWORD_DISPLAY_LENGTH = 20;

/** マスタから引く種類と、名前が引けないときの呼び方。要約の並び順でもある */
const CODE_KINDS = [
  { kind: 'genre', field: 'genres', label: 'ジャンル' },
  { kind: 'special', field: 'specials', label: '特集' },
  { kind: 'credit_card', field: 'creditCards', label: 'クレジットカード' },
] as const;

function yen(amount: number): string {
  return `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}円`;
}

/** マスタで名前を引く。1つでも引けなければ、その種類は件数で1項目にする(コードは出さない) */
function codeItems(codes: string[], names: Readonly<Record<string, string>> | undefined, label: string) {
  if (codes.length === 0) return [];
  const resolved = codes.map((code) =>
    names && Object.prototype.hasOwnProperty.call(names, code) ? names[code] : undefined,
  );
  return resolved.every((name) => name !== undefined)
    ? (resolved as string[])
    : [`${label}${codes.length}件`];
}

export function summarizeConditions(
  conditions: { budgetLimit: number | null; filters: SearchFilters },
  options: SummaryOptions,
): string {
  const { budgetLimit, filters } = conditions;
  const items: string[] = [];
  if (options.includeBudget && budgetLimit !== null) items.push(`${yen(budgetLimit)}以内`);

  const keyword = filters.keyword.trim();
  if (keyword !== '') {
    const chars = Array.from(keyword);
    const shown =
      chars.length > KEYWORD_DISPLAY_LENGTH
        ? `${chars.slice(0, KEYWORD_DISPLAY_LENGTH).join('')}…`
        : keyword;
    items.push(`「${shown}」`);
  }

  for (const { kind, field, label } of CODE_KINDS) {
    items.push(...codeItems(filters[field], options.names?.[kind], label));
  }

  const flags = new Set(filters.flags);
  items.push(...SEARCH_FLAGS.filter((f) => flags.has(f.key)).map((f) => f.label));

  if (filters.partyCapacity !== null) items.push(`${filters.partyCapacity}人以上の宴会`);

  const max = options.maxItems;
  if (max !== undefined && items.length > max) {
    return [...items.slice(0, max), `ほか${items.length - max}件`].join('・');
  }
  return items.join('・');
}
