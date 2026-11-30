// 店舗ページへのリンクを作る。リンクはこの関数だけが作る。
import type { Shop } from './shop';

/** config+api.ts が返すアフィリエイトの設定 */
export type AffiliateConfig = {
  enabled: boolean;
  /**
   * ASPのリンク形式。{url} に店舗URL、{affiliateId} に ID を埋める(どちらもエンコードする)。
   * 例: https://asp.example.com/click?id={affiliateId}&url={url}
   */
  linkFormat?: string;
  /** ASPのID */
  affiliateId?: string;
  /** 広告であることの表記の文言 */
  disclosureText?: string;
};

export type AppConfig = {
  affiliate: AffiliateConfig;
};

/** 店舗ページのURLを返す。アフィリエイトがオフなら店舗URLをそのまま返す */
export function buildShopLink(_shop: Shop, _config: AppConfig): string | undefined {
  throw new Error('not implemented');
}

/** 予約ボタンの近くに出す、広告であることの表記。アフィリエイトのリンクでなければ undefined */
export function affiliateDisclosure(_shop: Shop, _config: AppConfig): string | undefined {
  throw new Error('not implemented');
}
