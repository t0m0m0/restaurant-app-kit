// 検索の絞り込み条件(ジャンル、こだわり、宴会の人数、クレジットカード、特集、キーワード)。
// クライアントとサーバーの両方から使う純粋関数。ネットワークや React には触れない。
import { DEFAULT_RANGE_METERS, RANGE_METERS, type RangeMeters } from './api-types';
import { BUDGET_LIMIT_OPTIONS } from './budget';

export type SearchFlagKey = string;

export type SearchFlag = { key: SearchFlagKey; label: string; group: string };

/** こだわりのオンオフ。ホットペッパーの 0/1 のパラメータ名と、画面に出す名前、グループ */
export const SEARCH_FLAGS: readonly SearchFlag[] = [
  { key: 'private_room', label: '個室あり', group: '席・個室' },
  { key: 'horigotatsu', label: '掘りごたつあり', group: '席・個室' },
  { key: 'tatami', label: '座敷あり', group: '席・個室' },
  { key: 'charter', label: '貸切可', group: '席・個室' },
  { key: 'non_smoking', label: '禁煙席あり', group: '席・個室' },
  { key: 'barrier_free', label: 'バリアフリー', group: '席・個室' },
  { key: 'parking', label: '駐車場あり', group: '席・個室' },

  { key: 'free_drink', label: '飲み放題', group: '飲み物' },
  { key: 'cocktail', label: 'カクテル充実', group: '飲み物' },
  { key: 'shochu', label: '焼酎充実', group: '飲み物' },
  { key: 'sake', label: '日本酒充実', group: '飲み物' },
  { key: 'wine', label: 'ワイン充実', group: '飲み物' },
  { key: 'sommelier', label: 'ソムリエがいる', group: '飲み物' },

  { key: 'course', label: 'コースあり', group: '食事・営業' },
  { key: 'free_food', label: '食べ放題', group: '食事・営業' },
  { key: 'lunch', label: 'ランチあり', group: '食事・営業' },
  { key: 'midnight', label: '23時以降も営業', group: '食事・営業' },
  { key: 'midnight_meal', label: '23時以降も食事OK', group: '食事・営業' },
  { key: 'english', label: '英語メニューあり', group: '食事・営業' },

  { key: 'wifi', label: 'Wi-Fiあり', group: '設備・雰囲気' },
  { key: 'card', label: 'カード可', group: '設備・雰囲気' },
  { key: 'ktai', label: '携帯電話OK', group: '設備・雰囲気' },
  { key: 'night_view', label: '夜景がきれい', group: '設備・雰囲気' },
  { key: 'open_air', label: 'オープンエア', group: '設備・雰囲気' },
  { key: 'show', label: 'ライブ・ショーあり', group: '設備・雰囲気' },
  { key: 'equipment', label: 'エンタメ設備あり', group: '設備・雰囲気' },
  { key: 'karaoke', label: 'カラオケあり', group: '設備・雰囲気' },
  { key: 'band', label: 'バンド演奏可', group: '設備・雰囲気' },
  { key: 'tv', label: 'TV・プロジェクターあり', group: '設備・雰囲気' },

  { key: 'wedding', label: 'ウェディング二次会など', group: '利用シーン' },
  { key: 'pet', label: 'ペット可', group: '利用シーン' },
  { key: 'child', label: 'お子様連れOK', group: '利用シーン' },
];

const FLAG_KEYS: ReadonlySet<string> = new Set(SEARCH_FLAGS.map((f) => f.key));

/** ジャンル、クレジットカード、特集の指定の上限 */
export const MAX_CODES = 10;
export const MAX_KEYWORD_LENGTH = 100;
export const MAX_PARTY_CAPACITY = 9999;

const CODE_PATTERN = /^[A-Za-z0-9_]{1,20}$/;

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

/** コードの束の名前と、フィルターの項目の対応 */
const CODE_FIELDS = [
  { param: 'genre', field: 'genres' },
  { param: 'credit_card', field: 'creditCards' },
  { param: 'special', field: 'specials' },
] as const;

/** クライアント → プロキシのクエリ。指定がない条件は入れない */
export function filtersToQuery(filters: SearchFilters): URLSearchParams {
  const query = new URLSearchParams();
  for (const { param, field } of CODE_FIELDS) {
    for (const code of filters[field]) query.append(param, code);
  }
  for (const key of filters.flags) query.set(key, '1');
  if (filters.partyCapacity !== null) query.set('party_capacity', String(filters.partyCapacity));
  const keyword = filters.keyword.trim();
  if (keyword !== '') query.set('keyword', keyword);
  return query;
}

export type ParsedFilters =
  | { ok: true; params: Record<string, string> }
  | { ok: false; message: string };

/** プロキシがクエリを検査し、ホットペッパーに渡すパラメータにする。条件にないパラメータは渡さない */
export function parseSearchFilters(query: URLSearchParams): ParsedFilters {
  const params: Record<string, string> = {};

  for (const { param } of CODE_FIELDS) {
    const values = query.getAll(param);
    if (values.length === 0) continue;
    const codes = [...new Set(values.flatMap((v) => v.split(',').map((c) => c.trim())))];
    if (codes.some((c) => !CODE_PATTERN.test(c))) {
      return { ok: false, message: `${param} のコードの形が正しくありません` };
    }
    if (codes.length > MAX_CODES) {
      return { ok: false, message: `${param} は ${MAX_CODES} 個まで指定できます` };
    }
    params[param] = codes.join(',');
  }

  for (const key of FLAG_KEYS) {
    const value = query.get(key);
    if (value === null || value === '0') continue;
    if (value !== '1') return { ok: false, message: `${key} は 0 か 1 で指定してください` };
    params[key] = '1';
  }

  const party = query.get('party_capacity');
  if (party !== null) {
    if (!/^\d+$/.test(party) || Number(party) < 1 || Number(party) > MAX_PARTY_CAPACITY) {
      return {
        ok: false,
        message: `party_capacity は 1 から ${MAX_PARTY_CAPACITY} の整数で指定してください`,
      };
    }
    params.party_capacity = String(Number(party));
  }

  const keyword = query.get('keyword')?.trim() ?? '';
  if (keyword.length > MAX_KEYWORD_LENGTH) {
    return { ok: false, message: `keyword は ${MAX_KEYWORD_LENGTH} 文字までで指定してください` };
  }
  if (keyword !== '') params.keyword = keyword;

  return { ok: true, params };
}

/** 画面の間(ルートのパラメータ)で受け渡す形にする。指定がない条件は入れない */
export function filtersToRoute(filters: SearchFilters): Record<string, string> {
  const route: Record<string, string> = {};
  for (const { param, field } of CODE_FIELDS) {
    if (filters[field].length > 0) route[param] = filters[field].join(',');
  }
  if (filters.flags.length > 0) route.flags = filters.flags.join(',');
  if (filters.partyCapacity !== null) route.party = String(filters.partyCapacity);
  const keyword = filters.keyword.trim();
  if (keyword !== '') route.q = keyword;
  return route;
}

function splitUnique(value: string | undefined, accept: (item: string) => boolean): string[] {
  if (!value) return [];
  return [...new Set(value.split(',').map((v) => v.trim()).filter(accept))];
}

/** ルートのパラメータから条件を復元する。壊れた値は読み飛ばす */
export function filtersFromRoute(params: Record<string, string | undefined>): SearchFilters {
  const codes = (name: string) =>
    splitUnique(params[name], (c) => CODE_PATTERN.test(c)).slice(0, MAX_CODES);
  const party = params.party;
  const partyNumber = party !== undefined && /^\d+$/.test(party) ? Number(party) : 0;
  return {
    genres: codes('genre'),
    creditCards: codes('credit_card'),
    specials: codes('special'),
    flags: splitUnique(params.flags, (k) => FLAG_KEYS.has(k)),
    partyCapacity: partyNumber >= 1 && partyNumber <= MAX_PARTY_CAPACITY ? partyNumber : null,
    keyword: (params.q ?? '').trim().slice(0, MAX_KEYWORD_LENGTH),
  };
}

/** 指定した条件の件数(ジャンルなどは選んだ数、キーワードと人数は1) */
export function countFilters(filters: SearchFilters): number {
  return (
    filters.genres.length +
    filters.creditCards.length +
    filters.specials.length +
    filters.flags.length +
    (filters.partyCapacity !== null ? 1 : 0) +
    (filters.keyword.trim() !== '' ? 1 : 0)
  );
}

/** 検索結果のルートに入れる、場所と予算と絞り込みの条件(フェーズ14)。現在地の座標と除外ルールは含めない */
export type RouteConditions = {
  mode: 'current' | 'area';
  /** 現在地からの距離(メートル)。エリアで探すときも、フォームの値として持つ */
  range: RangeMeters;
  largeArea?: string;
  middleArea?: string;
  /** 任意。指定しなければ中エリア全体 */
  smallArea?: string;
  /** 予算の上限(円)。null は指定なし */
  budgetLimit: number | null;
  filters: SearchFilters;
};

/** 復元できなかった項目。決めた値(距離は1km、予算は指定なし、エリアは未選択)に戻してある */
export type UnknownCondition = 'range' | 'budget' | 'area';

export type RestoredConditions = RouteConditions & { unknown: UnknownCondition[] };

/** エリアのコードの形(ホットペッパーの Z011、Y055、X150 など) */
const AREA_CODE_PATTERN = /^[A-Za-z0-9]{1,10}$/;

/** ホームから検索結果を開くときのルートのパラメータ。現在地で探すときは coords を渡す */
export function conditionsToRoute(
  conditions: RouteConditions,
  extra: { label: string; coords?: { lat: number; lng: number } },
): Record<string, string> {
  const place: Record<string, string> =
    conditions.mode === 'current'
      ? {
          ...(extra.coords
            ? { lat: String(extra.coords.lat), lng: String(extra.coords.lng) }
            : {}),
          range: String(conditions.range),
        }
      : {
          ...(conditions.largeArea ? { large_area: conditions.largeArea } : {}),
          ...(conditions.middleArea ? { middle_area: conditions.middleArea } : {}),
          ...(conditions.smallArea ? { small_area: conditions.smallArea } : {}),
        };
  return {
    ...place,
    label: extra.label,
    ...(conditions.budgetLimit === null ? {} : { budget: String(conditions.budgetLimit) }),
    ...filtersToRoute(conditions.filters),
  };
}

/** 検索結果のルートのパラメータから条件を復元する。場所がまったくなければ undefined */
export function conditionsFromRoute(
  params: Record<string, string | undefined>,
): RestoredConditions | undefined {
  const unknown: UnknownCondition[] = [];
  const isCurrent = Boolean(params.lat && params.lng);
  const isArea = !isCurrent && Boolean(params.middle_area || params.large_area);
  if (!isCurrent && !isArea) return undefined;

  let range: RangeMeters = DEFAULT_RANGE_METERS;
  if (isCurrent) {
    const value = (RANGE_METERS as readonly number[]).find((m) => String(m) === params.range);
    if (value === undefined) unknown.push('range');
    else range = value as RangeMeters;
  }

  let budgetLimit: number | null = null;
  if (params.budget !== undefined && params.budget !== '') {
    const value = (BUDGET_LIMIT_OPTIONS as readonly number[]).find((y) => String(y) === params.budget);
    if (value === undefined) unknown.push('budget');
    else budgetLimit = value;
  }

  const restored: RestoredConditions = {
    mode: isCurrent ? 'current' : 'area',
    range,
    budgetLimit,
    filters: filtersFromRoute(params),
    unknown,
  };

  if (isArea) {
    const valid = (code: string | undefined) => code !== undefined && AREA_CODE_PATTERN.test(code);
    if (valid(params.large_area) && valid(params.middle_area)) {
      restored.largeArea = params.large_area;
      restored.middleArea = params.middle_area;
      // 小エリアの形が正しくないときは、中エリア全体として復元する
      restored.smallArea = valid(params.small_area) ? params.small_area : undefined;
      if (params.small_area && restored.smallArea === undefined) unknown.push('area');
    } else {
      unknown.push('area');
    }
  }
  return restored;
}
