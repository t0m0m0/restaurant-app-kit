// 検索の絞り込み条件(ジャンル、こだわり、宴会の人数、クレジットカード、特集、キーワード)。
// クライアントとサーバーの両方から使う純粋関数。ネットワークや React には触れない。

export type SearchFlagKey = string;

export type SearchFlag = { key: SearchFlagKey; label: string; group: string };

/** こだわりのオンオフ。ホットペッパーの 0/1 のパラメータ名と、画面に出す名前、グループ */
export const SEARCH_FLAGS: readonly SearchFlag[] = [];

/** ジャンル、クレジットカード、特集の指定の上限 */
export const MAX_CODES = 10;
export const MAX_KEYWORD_LENGTH = 100;
export const MAX_PARTY_CAPACITY = 9999;

export type SearchFilters = {
  genres: string[];
  creditCards: string[];
  specials: string[];
  flags: SearchFlagKey[];
  /** 宴会の人数。null は指定なし */
  partyCapacity: number | null;
  keyword: string;
};

export const EMPTY_FILTERS: SearchFilters = {
  genres: [],
  creditCards: [],
  specials: [],
  flags: [],
  partyCapacity: null,
  keyword: '',
};

/** クライアント → プロキシのクエリ。指定がない条件は入れない */
export function filtersToQuery(_filters: SearchFilters): URLSearchParams {
  throw new Error('not implemented');
}

export type ParsedFilters =
  | { ok: true; params: Record<string, string> }
  | { ok: false; message: string };

/** プロキシがクエリを検査し、ホットペッパーに渡すパラメータにする */
export function parseSearchFilters(_query: URLSearchParams): ParsedFilters {
  throw new Error('not implemented');
}

/** 画面の間(ルートのパラメータ)で受け渡す形にする。指定がない条件は入れない */
export function filtersToRoute(_filters: SearchFilters): Record<string, string> {
  throw new Error('not implemented');
}

/** ルートのパラメータから条件を復元する。壊れた値は読み飛ばす */
export function filtersFromRoute(_params: Record<string, string | undefined>): SearchFilters {
  throw new Error('not implemented');
}

/** 指定した条件の件数(ジャンルなどは選んだ数、キーワードと人数は1) */
export function countFilters(_filters: SearchFilters): number {
  throw new Error('not implemented');
}
