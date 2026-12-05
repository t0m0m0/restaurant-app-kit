// アプリの設定を返す。アフィリエイトのオンオフ、ASPのリンク形式、ID、表記の文言、vos を環境変数から読む。
// リクエストのたびに読むので、サーバーの環境変数を変えればアプリを出し直さずに切り替えられる
//
// - AFFILIATE_ENABLED: "true" のときだけオン。リクルートの書面承諾が取れるまでは設定しない
// - AFFILIATE_LINK_FORMAT: ASPのリンク形式。{url} と {affiliateId} を埋める(src/lib/links.ts)
// - AFFILIATE_ID: ASPのID
// - AFFILIATE_DISCLOSURE_TEXT: 予約ボタンの近くに出す、広告であることの表記
// - AFFILIATE_VOS: 店舗URLの vos パラメータに入れる値。バリューコマースなら nhppvccp99002
import type { AffiliateConfig, AppConfig } from '../../src/lib/links';

function readAffiliateConfig(): AffiliateConfig {
  const linkFormat = process.env.AFFILIATE_LINK_FORMAT;
  if (process.env.AFFILIATE_ENABLED !== 'true' || !linkFormat) return { enabled: false };

  const affiliate: AffiliateConfig = { enabled: true, linkFormat };
  const id = process.env.AFFILIATE_ID;
  const text = process.env.AFFILIATE_DISCLOSURE_TEXT;
  const vos = process.env.AFFILIATE_VOS;
  if (id) affiliate.affiliateId = id;
  if (text) affiliate.disclosureText = text;
  if (vos) affiliate.vos = vos;
  return affiliate;
}

export function GET(_request: Request): Response {
  const body: AppConfig = { affiliate: readAffiliateConfig() };
  // 切り替えがすぐ届くよう、長くはキャッシュさせない
  return Response.json(body, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
