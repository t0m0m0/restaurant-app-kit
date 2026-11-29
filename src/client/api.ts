// クライアントから自分のプロキシ(app/api/*+api.ts)を呼ぶ。ホットペッパーを直接は呼ばない。
import type { ApiErrorBody, ApiErrorCode, AreasResponse, SearchRadius, SearchResponse } from '@/lib/types';

export type SearchQuery =
  | { mode: 'location'; lat: number; lng: number; radius: SearchRadius; start?: number }
  | { mode: 'area'; largeArea: string; middleArea?: string; smallArea?: string; start?: number };

export type AreaLevel = 'large' | 'middle' | 'small';

export class ApiClientError extends Error {
  constructor(
    readonly code: ApiErrorCode | 'network_error',
    message: string,
  ) {
    super(message);
  }
}

export function searchQueryToParams(query: SearchQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.mode === 'location') {
    params.set('lat', String(query.lat));
    params.set('lng', String(query.lng));
    params.set('radius', String(query.radius));
  } else {
    params.set('large_area', query.largeArea);
    if (query.middleArea) params.set('middle_area', query.middleArea);
    if (query.smallArea) params.set('small_area', query.smallArea);
  }
  if (query.start) params.set('start', String(query.start));
  return params;
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { signal });
  } catch {
    throw new ApiClientError('network_error', '通信できませんでした。電波の良いところでもう一度お試しください');
  }
  const body = (await res.json().catch(() => null)) as T | ApiErrorBody | null;
  if (!res.ok || body === null) {
    const error = (body as ApiErrorBody | null)?.error;
    throw new ApiClientError(error?.code ?? 'upstream_error', error?.message ?? '検索に失敗しました');
  }
  return body as T;
}

export function fetchSearch(query: SearchQuery, signal?: AbortSignal): Promise<SearchResponse> {
  return getJson<SearchResponse>(`/api/search?${searchQueryToParams(query)}`, signal);
}

export function fetchAreas(level: AreaLevel, parent?: string, signal?: AbortSignal): Promise<AreasResponse> {
  const params = new URLSearchParams({ level });
  if (level === 'middle' && parent) params.set('large_area', parent);
  if (level === 'small' && parent) params.set('middle_area', parent);
  return getJson<AreasResponse>(`/api/areas?${params}`, signal);
}
