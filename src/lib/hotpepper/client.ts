// ホットペッパーグルメ Webサービスの呼び出しと、プロキシのレスポンス生成。サーバー側(+api.ts)からのみ使う。
import type { ApiErrorBody, ApiErrorCode } from '../types';
import type { HpError, HpResultsBase } from './types';

const BASE_URL = 'https://webservice.recruit.co.jp/hotpepper';

export type HotpepperApi = 'gourmet' | 'large_area' | 'middle_area' | 'small_area';

const STATUS: Record<ApiErrorCode, number> = {
  invalid_request: 400,
  server_misconfigured: 500,
  upstream_error: 502,
};

/** プロキシが決めた形のエラーを返す。メッセージは固定文言だけにし、上流の文言(キーを含みうる)は返さない */
export function errorResponse(code: ApiErrorCode, message: string, upstreamCode?: number): Response {
  const body: ApiErrorBody = { error: { code, message, ...(upstreamCode !== undefined ? { upstreamCode } : {}) } };
  return Response.json(body, { status: STATUS[code] });
}

export class ProxyError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly upstreamCode?: number,
  ) {
    super(message);
  }

  toResponse(): Response {
    return errorResponse(this.code, this.message, this.upstreamCode);
  }
}

function readApiKey(): string {
  const key = process.env.HOTPEPPER_API_KEY;
  if (!key) throw new ProxyError('server_misconfigured', 'サーバーの設定に問題があります');
  return key;
}

function firstError(error: HpError | HpError[] | undefined): HpError | null {
  if (Array.isArray(error)) return error[0] ?? {};
  return error ?? null;
}

/**
 * ホットペッパーのAPIを format=json で呼び、results を返す。
 * キーがない、通信に失敗した、HTTPエラー、JSONでない、エラーのレスポンス、のときは ProxyError を投げる。
 */
export async function callHotpepper<T extends HpResultsBase>(
  api: HotpepperApi,
  params: Record<string, string>,
): Promise<T> {
  const key = readApiKey();
  const url = new URL(`${BASE_URL}/${api}/v1/`);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  url.searchParams.set('key', key);
  url.searchParams.set('format', 'json');

  let text: string;
  try {
    const res = await fetch(url.toString());
    if (!res.ok) throw new ProxyError('upstream_error', 'ホットペッパーからエラーが返りました');
    text = await res.text();
  } catch (e) {
    if (e instanceof ProxyError) throw e;
    throw new ProxyError('upstream_error', 'ホットペッパーに接続できませんでした');
  }

  let results: T | undefined;
  try {
    results = (JSON.parse(text) as { results?: T }).results;
  } catch {
    results = undefined;
  }
  if (typeof results !== 'object' || results === null) {
    throw new ProxyError('upstream_error', 'ホットペッパーのレスポンスを読めませんでした');
  }

  const error = firstError(results.error);
  if (error) {
    const upstreamCode = Number(error.code);
    throw new ProxyError(
      'upstream_error',
      'ホットペッパーからエラーが返りました',
      Number.isFinite(upstreamCode) ? upstreamCode : undefined,
    );
  }
  return results;
}

export function toCount(value: unknown, fallback: number): number {
  const n = Number(value);
  return value !== undefined && value !== '' && Number.isFinite(n) ? n : fallback;
}
