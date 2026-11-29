// アプリ内で扱う店舗の型。ホットペッパーのレスポンスからサーバー側で変換して作る。
// 店名・説明文・写真はAPIの値をそのまま入れる(書き換えや要約をしない)。
// 欠けている項目は undefined にする。

export type Shop = {
  id: string;
  name: string;
  nameKana?: string;
  /** お店キャッチ */
  catch?: string;
  genre: {
    code?: string;
    name?: string;
    /** お店ジャンルキャッチ */
    catch?: string;
  };
  subGenre?: {
    code?: string;
    name?: string;
  };
  /** 検索用ディナー予算。budget.code がない店は undefined */
  budget?: {
    code?: string;
    name?: string;
    /** 平均ディナー予算(表示用の文字列) */
    average?: string;
  };
  address?: string;
  stationName?: string;
  access?: string;
  lat?: number;
  lng?: number;
  open?: string;
  close?: string;
  /** 店舗ページのURL(urls.pc) */
  url?: string;
  photo?: {
    large?: string;
    medium?: string;
    small?: string;
  };
  logoImage?: string;
  largeArea?: { code?: string; name?: string };
  middleArea?: { code?: string; name?: string };
  smallArea?: { code?: string; name?: string };
};
