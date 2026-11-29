// ホットペッパーAPIの呼び出しと、プロキシのエラーレスポンス。
// サーバー側(+api.ts)からだけ使う。APIキーはここでだけ読む。
import type { ApiErrorBody, ApiErrorCode } from '../api-types';

const BASE_URL = 'https://webservice.recruit.co.jp/hotpepper';

/** プロキシが返すエラーのレスポンス。message にはAPIキーやホットペッパーのURLを入れない */
export function errorResponse(status: number, code: ApiErrorCode, message: string): Response {
  const body: ApiErrorBody = { error: { code, message } };
  return Response.json(body, { status });
}

export type HotpepperResult =
  | { ok: true; results: Record<string, unknown> }
  | { ok: false; response: Response };

/**
 * ホットペッパーの API を呼び、results を返す。
 * 失敗したときは、そのままクライアントに返せるエラーレスポンスを返す。
 * @param path 例: 'gourmet/v1'
 */
export async function callHotpepper(
  path: string,
  params: Record<string, string>,
): Promise<HotpepperResult> {
  const key = process.env.HOTPEPPER_API_KEY;
  if (!key) {
    return {
      ok: false,
      response: errorResponse(500, 'server_misconfigured', 'サーバーの設定に不備があります'),
    };
  }

  const url = new URL(`${BASE_URL}/${path}/`);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  url.searchParams.set('format', 'json');
  // クライアントの値で上書きされないよう、キーは最後に設定する
  url.searchParams.set('key', key);

  const upstreamError = (): HotpepperResult => ({
    ok: false,
    response: errorResponse(502, 'upstream_error', '店舗情報を取得できませんでした'),
  });

  let res: Response;
  try {
    res = await fetch(url);
  } catch (e) {
    // エラーメッセージにキー付きのURLが入りうるので、レスポンスには含めない
    console.error('hotpepper: fetch failed', e instanceof Error ? e.name : typeof e);
    return upstreamError();
  }
  if (!res.ok) return upstreamError();

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return upstreamError();
  }

  // ホットペッパーはエラーでも HTTP 200 を返し、results.error に内容を入れる
  const results =
    typeof json === 'object' && json !== null ? (json as { results?: unknown }).results : undefined;
  if (typeof results !== 'object' || results === null || 'error' in results) {
    return upstreamError();
  }
  return { ok: true, results: results as Record<string, unknown> };
}
