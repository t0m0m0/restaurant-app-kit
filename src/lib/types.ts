// クライアントとサーバー(+api.ts)の両方から使う型。
// src/lib/hotpepper はサーバー専用なので、クライアントが使う型はここに置く。

export type CodeName = { code: string; name: string };

/** アプリ内で扱う店舗。ホットペッパーのレスポンスから変換する。文字列はAPIの値をそのまま持つ */
export type Shop = {
  id: string;
  name: string;
  nameKana: string;
  address: string;
  stationName: string;
  /** 欠けている、または数値にできないときは null */
  lat: number | null;
  lng: number | null;
  /** 欠けている項目は空文字 */
  genre: { code: string; name: string; catch: string };
  subGenre: CodeName | null;
  /** code が欠けている(空文字を含む)ときは null。null なら「予算不明」 */
  budget: { code: string | null; name: string; average: string };
  budgetMemo: string;
  catch: string;
  access: string;
  open: string;
  close: string;
  /** 欠けている、または数値にできないときは null */
  capacity: number | null;
  /** 店舗ページのURL(urls.pc)。欠けているときは空文字 */
  url: string;
  /** photo.pc の各サイズ。欠けているときは null */
  photo: { l: string | null; m: string | null; s: string | null };
  logoImage: string | null;
  largeArea: CodeName | null;
  middleArea: CodeName | null;
  smallArea: CodeName | null;
};

export type Area = CodeName;

/** 現在地検索の範囲(メートル)。ホットペッパーの range 1〜5 に対応する */
export type SearchRadius = 300 | 500 | 1000 | 2000 | 3000;

/** GET /api/search のレスポンス */
export type SearchResponse = {
  shops: Shop[];
  resultsAvailable: number;
  resultsReturned: number;
  resultsStart: number;
};

/** GET /api/areas のレスポンス */
export type AreasResponse = {
  areas: Area[];
};

/**
 * プロキシが返すエラーの形。
 * - invalid_request (400): クライアントの指定が不正
 * - server_misconfigured (500): サーバーにホットペッパーのAPIキーが設定されていない
 * - upstream_error (502): ホットペッパーがエラーを返した、通信できなかった、レスポンスが読めなかった
 */
export type ApiErrorCode = 'invalid_request' | 'server_misconfigured' | 'upstream_error';

export type ApiErrorBody = {
  error: {
    code: ApiErrorCode;
    message: string;
    /** ホットペッパーが返したエラーコード(1000, 2000, 3000)。あるときだけ */
    upstreamCode?: number;
  };
};
