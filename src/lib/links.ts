// 店舗ページへのリンクを作る。リンクはこの関数だけが作る。
// 並び順と除外判定にはアフィリエイトの有無を使わない(このファイルはリンクの見た目だけを決める)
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
  /**
   * 店舗URLの vos パラメータに入れる値(ホットペッパーが流入元を見分けるための値)。
   * あれば、店舗URLの vos をこの値にしてから {url} に埋める。なければ店舗URLをそのまま埋める。
   * 例: バリューコマース経由なら nhppvccp99002
   */
  vos?: string;
  /** 広告であることの表記の文言 */
  disclosureText?: string;
};

export type AppConfig = {
  affiliate: AffiliateConfig;
};

/** config に文言がないときの、広告であることの表記 */
export const DEFAULT_DISCLOSURE_TEXT =
  'このボタンは広告(アフィリエイトリンク)です。予約が成立すると、アプリの運営者が紹介料を受け取ることがあります。お店の並び順や除外には影響しません。';

/**
 * ASPのリンクへの変換。店舗URLと設定から、ASPのURLを作る。作れなければ undefined。
 * 置き換えで表せない形式のASPに変えるときは、そのASPに合わせた実装に差し替える
 */
export type AffiliateLinkConverter = (shopUrl: string, affiliate: AffiliateConfig) => string | undefined;

/**
 * linkFormat の {url} と {affiliateId} を埋める。バリューコマースのディープリンク
 * (https://ck.jp.ap.valuecommerce.com/servlet/referral?sid={affiliateId}&pid=<プログラムID>&vc_url={url})もこれで作る。
 * vos があれば、店舗URLの vos をその値にしてから埋める(バリューコマースなら nhppvccp99002)。
 * 店舗ページに着かない形式({url} がない)と、https でないURLは作らない
 */
export const templateLinkConverter: AffiliateLinkConverter = (shopUrl, affiliate) => {
  const { linkFormat, affiliateId, vos } = affiliate;
  if (!linkFormat || !linkFormat.includes('{url}')) return undefined;
  if (linkFormat.includes('{affiliateId}') && !affiliateId) return undefined;

  const target = vos ? withVos(shopUrl, vos) : shopUrl;
  if (target === undefined) return undefined;

  const link = linkFormat
    .replaceAll('{affiliateId}', encodeURIComponent(affiliateId ?? ''))
    .replaceAll('{url}', encodeURIComponent(target));
  return isHttpsUrl(link) ? link : undefined;
};

/** 店舗URLの vos パラメータを value にする(なければ付ける)。URLとして読めなければ undefined */
function withVos(shopUrl: string, value: string): string | undefined {
  try {
    const url = new URL(shopUrl);
    url.searchParams.set('vos', value);
    return url.toString();
  } catch {
    return undefined;
  }
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function affiliateLink(shop: Shop, config: AppConfig): string | undefined {
  if (!config.affiliate.enabled || !shop.url) return undefined;
  return templateLinkConverter(shop.url, config.affiliate);
}

/** 店舗ページのURLを返す。アフィリエイトがオフか、変換できなければ店舗URLをそのまま返す */
export function buildShopLink(shop: Shop, config: AppConfig): string | undefined {
  return affiliateLink(shop, config) ?? shop.url;
}

/** 予約ボタンの近くに出す、広告であることの表記。アフィリエイトのリンクでなければ undefined */
export function affiliateDisclosure(shop: Shop, config: AppConfig): string | undefined {
  if (affiliateLink(shop, config) === undefined) return undefined;
  const text = config.affiliate.disclosureText?.trim();
  return text ? text : DEFAULT_DISCLOSURE_TEXT;
}

/**
 * Google マップで店を探すリンク(Maps URLs の検索)。APIキーは使わない。
 * 住所があれば「店名,住所」、なければ「緯度,経度」で探す。どちらもなければ undefined
 */
export function buildGoogleMapsLink(shop: Shop): string | undefined {
  const query = googleMapsQuery(shop);
  if (query === undefined) return undefined;
  // URLSearchParams がエンコードする(空白は +、カンマは %2C、& と # も)
  const params = new URLSearchParams({ api: '1', query });
  return `${GOOGLE_MAPS_SEARCH_URL}?${params.toString()}`;
}

const GOOGLE_MAPS_SEARCH_URL = 'https://www.google.com/maps/search/';

/** Maps URLs の query。店の詳細を出すときに勧められている「店名,住所」を優先する */
function googleMapsQuery(shop: Shop): string | undefined {
  const name = shop.name.trim();
  const address = shop.address?.trim();
  if (address) return name ? `${name},${address}` : address;
  const { lat, lng } = shop;
  if (Number.isFinite(lat) && Number.isFinite(lng)) return `${lat},${lng}`;
  return undefined;
}
