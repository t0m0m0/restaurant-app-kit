import type { Shop } from './types';

/** アフィリエイトの設定。config+api.ts(フェーズ4)が環境変数から返す */
export type AffiliateConfig = {
  enabled: boolean;
  /** ASPのリンク形式。ASPが決まるまでは null */
  linkFormat: string | null;
  affiliateId: string | null;
  /** 予約ボタンの近くに出す広告表記 */
  disclosure: string | null;
};

/** 店舗ページへのリンクを作る。リンクはこの関数だけが作る */
export function buildShopLink(shop: Shop, config: AffiliateConfig): string {
  throw new Error('not implemented');
}
