// クライアントと API Routes(app/api/**/+api.ts)の間でやりとりする型。
// クライアントからも import するので、ネットワークや APIキーには触れない。

import type { Shop } from './shop';

/** 現在地検索の範囲(メートル)。ホットペッパーの range 1〜5 に対応する */
export const RANGE_METERS = [300, 500, 1000, 2000, 3000] as const;
export type RangeMeters = (typeof RANGE_METERS)[number];
export const DEFAULT_RANGE_METERS: RangeMeters = 1000;

/**
 * GET /api/search のクエリ
 * - 現在地: lat, lng, range(メートル。省略時は1000)
 * - エリア: large_area, middle_area, small_area(どれか1つ以上)
 * - start: 取得の開始位置(1始まり。省略時は1)
 * - 絞り込み条件(フェーズ7。すべて任意): genre、credit_card、special(繰り返しかカンマ区切り)、
 *   keyword、party_capacity、こだわりのオンオフ(例: private_room=1)。詳しくは src/lib/search-conditions.ts
 * 予算はクエリに含めない(予算の上限による絞り込みはクライアントで行う)
 */
export type SearchResponse = {
  shops: Shop[];
  /** 条件に合う総件数(results_available) */
  resultsAvailable: number;
  /** このレスポンスの件数(results_returned) */
  resultsReturned: number;
  /** このレスポンスの開始位置(results_start) */
  resultsStart: number;
};

export type AreaLevel = 'large' | 'middle' | 'small';

export type Area = {
  code: string;
  name: string;
};

/**
 * GET /api/areas のクエリ
 * - level=large: 大エリアの一覧
 * - level=middle&large_area=Z011: その大エリアの中エリアの一覧
 * - level=small&middle_area=Y055: その中エリアの小エリアの一覧
 */
export type AreasResponse = {
  areas: Area[];
};

/** GET /api/masters の kind。ジャンル、クレジットカード、特集のマスタ */
export const MASTER_KINDS = ['genre', 'credit_card', 'special'] as const;
export type MasterKind = (typeof MASTER_KINDS)[number];

/**
 * GET /api/masters のクエリ
 * - kind: genre、credit_card、special のどれか
 */
export type MastersResponse = {
  items: { code: string; name: string }[];
};

/** 件数確認で1回のリクエストに入れられるブランドの数 */
export const MAX_BRANDS_PER_REQUEST = 10;

/**
 * GET /api/brand-count のクエリ
 * - brand: ブランド名。1〜10個。brand=A&brand=B のように繰り返す
 * エリアや現在地は受け取っても使わない(全国の件数で判定する)
 */
export type BrandCountResponse = {
  /**
   * ブランドごとの総件数(results_available)。リクエストの順。
   * ホットペッパーから件数を取れなかったブランドは入らない
   */
  counts: { brand: string; count: number }[];
};

/**
 * GET /api/shop のクエリ
 * - id: 店舗ID(例: J000000001)。1つだけ
 * 店舗詳細のURLを直接開いたときなど、検索結果のキャッシュに店がないときに使う
 */
export type ShopResponse = {
  shop: Shop;
};

export type ApiErrorCode =
  /** クライアントからのクエリが不正 */
  | 'bad_request'
  /** 指定した店舗IDの店がない */
  | 'not_found'
  /** サーバーの設定不備(APIキーがないなど) */
  | 'server_misconfigured'
  /** ホットペッパーがエラーを返した、または応答がなかった */
  | 'upstream_error';

/** プロキシがエラーのときに返す形。HTTPステータスは 4xx か 5xx */
export type ApiErrorBody = {
  error: {
    code: ApiErrorCode;
    /** 利用者に見せてよい短い説明。APIキーやホットペッパーへのURLは含めない */
    message: string;
  };
};
