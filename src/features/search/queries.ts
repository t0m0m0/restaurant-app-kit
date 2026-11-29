// TanStack Query で API Routes を呼ぶ
import { useQuery, type QueryClient } from '@tanstack/react-query';

import type { AreaLevel, AreasResponse, SearchResponse } from '@/lib/api-types';
import type { Shop } from '@/lib/shop';

import { getJson } from './api';

/** 検索プロキシに渡す場所の指定 */
export type SearchPlace =
  | { kind: 'current'; lat: number; lng: number; range: number }
  | { kind: 'area'; middleArea: string; smallArea?: string };

export function searchParamsOf(place: SearchPlace, start = 1): URLSearchParams {
  const params = new URLSearchParams();
  if (place.kind === 'current') {
    params.set('lat', String(place.lat));
    params.set('lng', String(place.lng));
    params.set('range', String(place.range));
  } else {
    params.set('middle_area', place.middleArea);
    if (place.smallArea) params.set('small_area', place.smallArea);
  }
  params.set('start', String(start));
  return params;
}

const SEARCH_KEY = 'search';

export function useShopSearch(place: SearchPlace | undefined) {
  return useQuery({
    queryKey: [SEARCH_KEY, place],
    queryFn: ({ signal }) =>
      getJson<SearchResponse>('/api/search', searchParamsOf(place!), signal),
    enabled: place !== undefined,
  });
}

/**
 * 検索結果のキャッシュから店を探す。店舗データは端末に保存しないので、キャッシュになければ undefined。
 * 同じ店が複数の検索結果にあるときは、いちばん新しく取得したものを使う
 */
export function findCachedShop(client: QueryClient, id: string): Shop | undefined {
  const queries = client
    .getQueryCache()
    .findAll({ queryKey: [SEARCH_KEY] })
    .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt);
  for (const query of queries) {
    const shop = (query.state.data as SearchResponse | undefined)?.shops.find((s) => s.id === id);
    if (shop) return shop;
  }
  return undefined;
}

export function useAreas(level: AreaLevel, parentCode?: string) {
  return useQuery({
    queryKey: ['areas', level, parentCode ?? null],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ level });
      if (level === 'middle' && parentCode) params.set('large_area', parentCode);
      if (level === 'small' && parentCode) params.set('middle_area', parentCode);
      return getJson<AreasResponse>('/api/areas', params, signal);
    },
    enabled: level === 'large' || parentCode !== undefined,
    // エリアマスタは変わりにくいので長めに使い回す(24時間以内)
    staleTime: 1000 * 60 * 60,
  });
}
