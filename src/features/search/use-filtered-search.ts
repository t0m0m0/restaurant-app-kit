// 検索結果の一覧と除外内訳で共有する、検索条件の読み取りと絞り込み
import { useCallback, useMemo } from 'react';

import { useExclusionRules } from '@/features/exclusion/rules-context';
import { summarizeExclusions } from '@/lib/exclusion';
import { filterShops } from '@/lib/filter-shops';
import type { Shop } from '@/lib/shop';

import { shopsOf, useShopSearch, type SearchPlace } from './queries';

/** 一覧と内訳の画面に渡す検索条件(ルートのパラメータ) */
export type SearchRouteParams = {
  lat?: string;
  lng?: string;
  range?: string;
  middle_area?: string;
  small_area?: string;
  label?: string;
  budget?: string;
};

export function placeOf(params: SearchRouteParams): SearchPlace | undefined {
  if (params.lat && params.lng) {
    return {
      kind: 'current',
      lat: Number(params.lat),
      lng: Number(params.lng),
      range: Number(params.range) || 1000,
    };
  }
  if (params.middle_area) {
    return { kind: 'area', middleArea: params.middle_area, smallArea: params.small_area };
  }
  return undefined;
}

/** 画面の間で検索条件を受け渡すときに、検索に関わるパラメータだけを残す */
export function searchParamsForRoute(params: SearchRouteParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of [
    'lat',
    'lng',
    'range',
    'middle_area',
    'small_area',
    'label',
    'budget',
  ] as const) {
    const value = params[key];
    if (value) out[key] = value;
  }
  return out;
}

/**
 * 検索して、予算の上限と除外ルールで絞る。
 * ルールを変えると、取り直さずに、取った店を絞り直す
 */
export function useFilteredSearch(params: SearchRouteParams) {
  const { rules, loaded } = useExclusionRules();
  // クエリキーは中身で比べられるので、毎回作り直してよい
  const place = placeOf(params);
  const budgetLimit = params.budget ? Number(params.budget) : null;

  const countKept = useCallback(
    (shops: Shop[]) => filterShops(shops, { budgetLimit, rules }).kept.length,
    [budgetLimit, rules],
  );
  // ルールを読み込む前に検索すると、外すはずの店で20件と数えてしまうので待つ
  const query = useShopSearch(loaded ? place : undefined, budgetLimit, countKept);

  const shops = useMemo(() => shopsOf(query.data), [query.data]);
  const filtered = useMemo(
    () => filterShops(shops, { budgetLimit, rules }),
    [shops, budgetLimit, rules],
  );
  const breakdown = useMemo(
    () => summarizeExclusions(filtered.excluded, rules),
    [filtered.excluded, rules],
  );
  const lastBatch = query.data?.pages.at(-1);

  return {
    query,
    place,
    budgetLimit,
    rulesLoaded: loaded,
    /** 取った店の数(絞り込む前) */
    fetchedCount: shops.length,
    resultsAvailable: lastBatch?.resultsAvailable ?? 0,
    filtered,
    breakdown,
  };
}
