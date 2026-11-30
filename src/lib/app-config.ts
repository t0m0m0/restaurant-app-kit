// アプリの設定(GET /api/config)の取得。取れなかったときはアフィリエイトをオフにする
import type { AppConfig } from './links';

export const AFFILIATE_OFF_CONFIG: AppConfig = { affiliate: { enabled: false } };

/** レスポンスの本文を AppConfig にする。形がおかしければオフ */
export function parseAppConfig(_value: unknown): AppConfig {
  throw new Error('not implemented');
}

/** config を取る。失敗しても例外を投げず、オフの config を返す */
export async function fetchAppConfig(_fetchFn: typeof fetch = fetch): Promise<AppConfig> {
  throw new Error('not implemented');
}
