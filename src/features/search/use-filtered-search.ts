// 検索結果の一覧と除外内訳で共有する、検索条件の読み取りと絞り込み
import { useCallback, useMemo } from 'react';

import { useChainVerdicts } from '@/features/chain/chain-context';
import { useChainCounts } from '@/features/chain/use-chain-counts';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { createIsChain } from '@/lib/chain';
import { summarizeExclusions, type ExclusionContext } from '@/lib/exclusion';
import { filterShops } from '@/lib/filter-shops';
import { filtersFromRoute } from '@/lib/search-conditions';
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
  /** 絞り込み条件。形は src/lib/search-conditions.ts の filtersToRoute */
  genre?: string;
  credit_card?: string;
  special?: string;
  flags?: string;
  party?: string;
  q?: string;
  /**
   * 「この条件で探す」を押すたびに作る、検索のID。件数確認の「1回の検索で10ブランドまで」を数える単位。
   * 検索結果から開く除外の内訳にも同じIDを渡し、同じ検索として数える
   */
  search_id?: string;
};

/** 新しい検索のID。端末の中で重ならなければよい */
export function newSearchId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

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
    'genre',
    'credit_card',
    'special',
    'flags',
    'party',
    'q',
    'search_id',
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
  const { rules, loaded: rulesLoaded } = useExclusionRules();
  const { knowledge, loaded: chainLoaded } = useChainVerdicts();
  const loaded = rulesLoaded && chainLoaded;
  // クエリキーは中身で比べられるので、毎回作り直してよい
  const place = placeOf(params);
  const budgetLimit = params.budget ? Number(params.budget) : null;
  const filters = useMemo(
    () => filtersFromRoute(params),
    [params.genre, params.credit_card, params.special, params.flags, params.party, params.q],
  );
  const ctx = useMemo<ExclusionContext>(() => ({ isChain: createIsChain(knowledge) }), [knowledge]);

  const countKept = useCallback(
    (shops: Shop[]) => filterShops(shops, { budgetLimit, rules, ctx }).kept.length,
    [budgetLimit, rules, ctx],
  );
  // ルールと判定結果を読み込む前に検索すると、外すはずの店で20件と数えてしまうので待つ
  const query = useShopSearch(loaded ? place : undefined, filters, budgetLimit, countKept);

  const shops = useMemo(() => shopsOf(query.data), [query.data]);
  const filtered = useMemo(
    () => filterShops(shops, { budgetLimit, rules, ctx }),
    [shops, budgetLimit, rules, ctx],
  );

  // チェーン判定の件数確認。ほかのルールですでに外れている店のために、10ブランドの枠を使わない
  const chainActive = rules.some((r) => r.type === 'chain' && r.enabled);
  const chainCandidates = useMemo(
    () =>
      chainActive
        ? filterShops(shops, { budgetLimit, rules: rules.filter((r) => r.type !== 'chain') }).kept
        : [],
    [chainActive, shops, budgetLimit, rules],
  );
  // 同じ条件でも、探し直したら別の検索として数える(前の検索で確かめられなかったブランドをまた確かめる)
  const searchKey = params.search_id ?? JSON.stringify([place ?? null, filters, budgetLimit]);
  const checkingChains = useChainCounts(searchKey, chainCandidates, chainActive);
  const breakdown = useMemo(
    () => summarizeExclusions(filtered.excluded, rules),
    [filtered.excluded, rules],
  );
  const lastBatch = query.data?.pages.at(-1);

  return {
    query,
    place,
    filters,
    budgetLimit,
    rulesLoaded: loaded,
    /** チェーンかどうかを確かめている途中なら true */
    checkingChains,
    /** 取った店の数(絞り込む前) */
    fetchedCount: shops.length,
    resultsAvailable: lastBatch?.resultsAvailable ?? 0,
    filtered,
    breakdown,
  };
}
