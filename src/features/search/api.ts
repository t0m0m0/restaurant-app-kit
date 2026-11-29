// 自前の API Routes(app/api/**/+api.ts)を呼ぶ。ホットペッパーは直接呼ばない
import type { ApiErrorBody, ApiErrorCode } from '@/lib/api-types';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly code: ApiErrorCode | 'network_error',
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null) return false;
  const error = (value as { error?: unknown }).error;
  return typeof error === 'object' && error !== null && typeof (error as { message?: unknown }).message === 'string';
}

export async function getJson<T>(path: string, params: URLSearchParams, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${path}?${params.toString()}`, { signal });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw e;
    throw new ApiRequestError('通信できませんでした。電波の状態を確かめてください', 'network_error', 0);
  }
  const body: unknown = await res.json().catch(() => undefined);
  if (!res.ok) {
    if (isErrorBody(body)) throw new ApiRequestError(body.error.message, body.error.code, res.status);
    throw new ApiRequestError('店舗情報を取得できませんでした', 'upstream_error', res.status);
  }
  return body as T;
}

/** 画面に出すエラーの文言 */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) return error.message;
  return '店舗情報を取得できませんでした';
}
