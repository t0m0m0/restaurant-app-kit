// アプリの設定(GET /api/config)の取得。取れなかったときはアフィリエイトをオフにする
import type { AffiliateConfig, AppConfig } from './links';

export const AFFILIATE_OFF_CONFIG: AppConfig = { affiliate: { enabled: false } };

const CONFIG_PATH = '/api/config';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** レスポンスの本文を AppConfig にする。形がおかしければオフ */
export function parseAppConfig(value: unknown): AppConfig {
  if (!isObject(value) || !isObject(value.affiliate)) return AFFILIATE_OFF_CONFIG;
  const { enabled, linkFormat, affiliateId, disclosureText, vos } = value.affiliate;
  if (enabled !== true) return AFFILIATE_OFF_CONFIG;
  if (typeof linkFormat !== 'string' || linkFormat === '') return AFFILIATE_OFF_CONFIG;

  const affiliate: AffiliateConfig = { enabled: true, linkFormat };
  const id = optionalString(affiliateId);
  const text = optionalString(disclosureText);
  const vosValue = optionalString(vos);
  if (id !== undefined) affiliate.affiliateId = id;
  if (text !== undefined) affiliate.disclosureText = text;
  if (vosValue !== undefined) affiliate.vos = vosValue;
  return { affiliate };
}

/** config を取る。失敗しても例外を投げず、オフの config を返す */
export async function fetchAppConfig(fetchFn: typeof fetch = fetch): Promise<AppConfig> {
  try {
    const res = await fetchFn(CONFIG_PATH);
    if (!res.ok) return AFFILIATE_OFF_CONFIG;
    return parseAppConfig(await res.json());
  } catch {
    return AFFILIATE_OFF_CONFIG;
  }
}
