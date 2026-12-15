// TanStack Query で API Routes を呼ぶ
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import type {
  AreaLevel,
  AreasResponse,
  MasterKind,
  MastersResponse,
  SearchResponse,
  ShopResponse,
} from '@/lib/api-types';
import { loadBatch, type SearchBatch } from '@/lib/pagination';
import { filtersToQuery, type SearchFilters } from '@/lib/search-conditions';
import type { Shop } from '@/lib/shop';

import { ApiRequestError, getJson } from './api';

/** 検索プロキシに渡す場所の指定 */
export type SearchPlace =
  | { kind: 'current'; lat: number; lng: number; range: number }
  | { kind: 'area'; middleArea: string; smallArea?: string };

export function searchParamsOf(
  place: SearchPlace,
  filters: SearchFilters,
  start = 1,
): URLSearchParams {
  const params = filtersToQuery(filters);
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

/** 検索結果のクエリキー */
export function searchQueryKey(place: SearchPlace | undefined, filters: SearchFilters, budgetLimit: number | null) {
  return [SEARCH_KEY, place, filters, budgetLimit] as const;
}

/**
 * 検索結果を読み込む。1回の読み込み(1ページ分のデータ)は loadBatch で、
 * 絞り込みのあとに20件残るまで、最大5ページを取る。続きは fetchNextPage で読む。
 *
 * countKept は、取った店のうち絞り込み(予算と除外)のあとに残る件数を返す関数。
 * 予算の上限は何ページ取るかに関わるのでクエリキーに入れる。絞り込み条件はAPIに渡すのでクエリキーに入れる。
 * 除外ルールはクエリキーに入れない。ルールを変えても取り直さず、取った店を絞り直す
 */
export function useShopSearch(
  place: SearchPlace | undefined,
  filters: SearchFilters,
  budgetLimit: number | null,
  countKept: (shops: Shop[]) => number,
) {
  const countRef = useRef(countKept);
  useEffect(() => {
    countRef.current = countKept;
  });

  return useInfiniteQuery({
    queryKey: searchQueryKey(place, filters, budgetLimit),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      loadBatch(
        (start) => getJson<SearchResponse>('/api/search', searchParamsOf(place!, filters, start), signal),
        { start: pageParam, countKept: (shops) => countRef.current(shops) },
      ),
    getNextPageParam: (last: SearchBatch) => last.nextStart ?? undefined,
    enabled: place !== undefined,
  });
}

/** 読み込んだ店を、取った順に1つの一覧にする。ページの境目で同じ店が重なったら最初のものを使う */
export function shopsOf(data: InfiniteData<SearchBatch> | undefined): Shop[] {
  if (!data) return [];
  const seen = new Set<string>();
  const shops: Shop[] = [];
  for (const batch of data.pages) {
    for (const shop of batch.shops) {
      if (seen.has(shop.id)) continue;
      seen.add(shop.id);
      shops.push(shop);
    }
  }
  return shops;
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
    const data = query.state.data as InfiniteData<SearchBatch> | undefined;
    const shop = shopsOf(data).find((s) => s.id === id);
    if (shop) return shop;
  }
  return undefined;
}

/**
 * 店舗詳細に出す店。検索結果のキャッシュにあればそれを使い、なければ店舗IDで1件取る。
 * Web で店舗詳細のURLを直接開いたときや、ページを読み込み直したときに取りにいく。
 * 取った店はメモリにだけ持ち、端末には保存しない
 */
export function useShop(id: string | undefined) {
  const client = useQueryClient();
  const cached = id ? findCachedShop(client, id) : undefined;
  const query = useQuery({
    queryKey: ['shop', id],
    queryFn: async ({ signal }) => {
      const body = await getJson<ShopResponse>('/api/shop', new URLSearchParams({ id: id! }), signal);
      return body.shop;
    },
    enabled: id !== undefined && cached === undefined,
    // 店がないときは取り直しても変わらない
    retry: (count, error) =>
      !(error instanceof ApiRequestError && error.code === 'not_found') && count < 1,
  });
  return {
    shop: cached ?? query.data,
    isLoading: cached === undefined && query.isLoading,
    error: cached === undefined ? query.error : null,
    refetch: query.refetch,
  };
}

/** エリアマスタ。enabled が false の間は取りにいかない(条件の変更でエリアの名前を引くとき) */
export function useAreas(level: AreaLevel, parentCode?: string, enabled = true) {
  return useQuery({
    queryKey: ['areas', level, parentCode ?? null],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ level });
      if (level === 'middle' && parentCode) params.set('large_area', parentCode);
      if (level === 'small' && parentCode) params.set('middle_area', parentCode);
      return getJson<AreasResponse>('/api/areas', params, signal);
    },
    enabled: enabled && (level === 'large' || parentCode !== undefined),
    // エリアマスタは変わりにくいので長めに使い回す(24時間以内)
    staleTime: 1000 * 60 * 60,
  });
}

/** ジャンル、クレジットカード、特集のマスタ。enabled が false の間は取りにいかない */
export function useMasters(kind: MasterKind, enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['masters', kind],
    queryFn: ({ signal }) =>
      getJson<MastersResponse>('/api/masters', new URLSearchParams({ kind }), signal),
    // マスタは変わりにくいので長めに使い回す(24時間以内)
    staleTime: 1000 * 60 * 60,
  });
}
