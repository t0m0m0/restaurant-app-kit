// 検索画面とエリア選択画面で共有する検索条件。端末には保存しない(アプリを閉じると消える)。
import { useSyncExternalStore } from 'react';

import type { Area, SearchRadius } from '@/lib/types';

export type AreaSelection = { large: Area; middle: Area; small: Area | null };

export type SearchState = {
  mode: 'location' | 'area';
  radius: SearchRadius;
  area: AreaSelection | null;
  /** 予算の上限(円)。null は指定なし */
  maxBudget: number | null;
};

export const RADIUS_OPTIONS: { value: SearchRadius; label: string }[] = [
  { value: 300, label: '300m' },
  { value: 500, label: '500m' },
  { value: 1000, label: '1km' },
  { value: 2000, label: '2km' },
  { value: 3000, label: '3km' },
];

let state: SearchState = { mode: 'location', radius: 1000, area: null, maxBudget: null };
const listeners = new Set<() => void>();

export function updateSearchState(patch: Partial<SearchState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSearchState(): SearchState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
