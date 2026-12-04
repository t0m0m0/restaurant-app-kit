// 検索画面とエリア選択画面で共有する検索条件。端末には保存しない
import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import { DEFAULT_RANGE_METERS, type Area, type RangeMeters } from '@/lib/api-types';
import { EMPTY_FILTERS, type SearchFilters } from '@/lib/search-conditions';

export type PlaceMode = 'current' | 'area';

export type SearchConditions = {
  mode: PlaceMode;
  range: RangeMeters;
  largeArea?: Area;
  middleArea?: Area;
  /** 任意。指定しなければ中エリア全体 */
  smallArea?: Area;
  /** 予算の上限(円)。null は指定なし */
  budgetLimit: number | null;
  /** 絞り込み条件(ジャンル、こだわり、人数、カード、特集、キーワード) */
  filters: SearchFilters;
};

type Actions = {
  setMode: (mode: PlaceMode) => void;
  setRange: (range: RangeMeters) => void;
  /** 大エリアを選ぶと、中エリアと小エリアは選び直しになる */
  setLargeArea: (area: Area) => void;
  /** 中エリアを選ぶと、小エリアは選び直しになる */
  setMiddleArea: (area: Area) => void;
  setSmallArea: (area: Area | undefined) => void;
  setBudgetLimit: (limit: number | null) => void;
  /** 指定した項目だけを変える */
  updateFilters: (patch: Partial<SearchFilters>) => void;
  clearFilters: () => void;
};

const Context = createContext<(SearchConditions & Actions) | null>(null);

const initial: SearchConditions = {
  mode: 'current',
  range: DEFAULT_RANGE_METERS,
  budgetLimit: null,
  filters: EMPTY_FILTERS,
};

export function SearchConditionsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);

  const value = useMemo(
    () => ({
      ...state,
      setMode: (mode: PlaceMode) => setState((s) => ({ ...s, mode })),
      setRange: (range: RangeMeters) => setState((s) => ({ ...s, range })),
      setLargeArea: (largeArea: Area) =>
        setState((s) =>
          s.largeArea?.code === largeArea.code
            ? s
            : { ...s, largeArea, middleArea: undefined, smallArea: undefined },
        ),
      setMiddleArea: (middleArea: Area) =>
        setState((s) =>
          s.middleArea?.code === middleArea.code ? s : { ...s, middleArea, smallArea: undefined },
        ),
      setSmallArea: (smallArea: Area | undefined) => setState((s) => ({ ...s, smallArea })),
      setBudgetLimit: (budgetLimit: number | null) => setState((s) => ({ ...s, budgetLimit })),
      updateFilters: (patch: Partial<SearchFilters>) =>
        setState((s) => ({ ...s, filters: { ...s.filters, ...patch } })),
      clearFilters: () => setState((s) => ({ ...s, filters: EMPTY_FILTERS })),
    }),
    [state],
  );

  return <Context value={value}>{children}</Context>;
}

export function useSearchConditions() {
  const value = use(Context);
  if (!value) throw new Error('SearchConditionsProvider の中で使ってください');
  return value;
}
