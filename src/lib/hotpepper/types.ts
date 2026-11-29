// ホットペッパーグルメ Webサービスのレスポンス型(format=json)。サーバー側からのみ使う。
// https://webservice.recruit.co.jp/doc/hotpepper/reference.html
// 項目が欠けることがあり、数値が文字列で返ることもあるので、すべて省略可能・緩い型にしておく。

export type HpCodeName = { code?: string; name?: string };

export type HpShop = {
  id?: string;
  name?: string;
  logo_image?: string;
  name_kana?: string;
  address?: string;
  station_name?: string;
  ktai_coupon?: number | string;
  large_service_area?: HpCodeName;
  service_area?: HpCodeName;
  large_area?: HpCodeName;
  middle_area?: HpCodeName;
  small_area?: HpCodeName;
  lat?: number | string;
  lng?: number | string;
  genre?: { code?: string; name?: string; catch?: string };
  sub_genre?: HpCodeName;
  budget?: { code?: string; name?: string; average?: string };
  budget_memo?: string;
  catch?: string;
  capacity?: number | string;
  access?: string;
  mobile_access?: string;
  urls?: { pc?: string };
  photo?: {
    pc?: { l?: string; m?: string; s?: string };
    mobile?: { l?: string; s?: string };
  };
  open?: string;
  close?: string;
  [key: string]: unknown;
};

export type HpError = { code?: number | string; message?: string };

export type HpResultsBase = {
  api_version?: string;
  results_available?: number | string;
  results_returned?: number | string;
  results_start?: number | string;
  /** リファレンスの例はXMLで単一要素。JSONでは配列で返ることがあるので両方受ける */
  error?: HpError | HpError[];
};

export type HpGourmetResponse = {
  results?: HpResultsBase & { shop?: HpShop[] };
};

export type HpLargeAreaResponse = {
  results?: HpResultsBase & {
    large_area?: (HpCodeName & { service_area?: HpCodeName; large_service_area?: HpCodeName })[];
  };
};

export type HpMiddleAreaResponse = {
  results?: HpResultsBase & {
    middle_area?: (HpCodeName & { large_area?: HpCodeName })[];
  };
};

export type HpSmallAreaResponse = {
  results?: HpResultsBase & {
    small_area?: (HpCodeName & { middle_area?: HpCodeName; large_area?: HpCodeName })[];
  };
};
