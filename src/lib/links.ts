// 店舗ページへのリンクを作る。リンクはこの関数だけが作る。
import type { Shop } from './shop';

/** config+api.ts が返すアフィリエイトの設定(フェーズ4で中身を決める) */
export type AffiliateConfig = {
  enabled: boolean;
  /** ASPのリンク形式。ASPが決まるまでは未使用 */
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
