// 検索結果のルートの条件を、検索の条件のフォームの形に戻す(フェーズ14)。
// エリアの名前はルートに入れていないので、エリアマスタから引く
import { useMemo } from 'react';

import type { Area } from '@/lib/api-types';
import { conditionsFromRoute, type UnknownCondition } from '@/lib/search-conditions';

import type { SearchConditions } from './conditions';
import { useAreas } from './queries';
import type { SearchRouteParams } from './use-filtered-search';

export type RestoreResult =
  /** 場所がなく、戻せない */
  | { status: 'none' }
  /** エリアの名前を引いている */
  | { status: 'loading' }
  | { status: 'ready'; conditions: SearchConditions; unknown: UnknownCondition[] };

const UNKNOWN_LABELS: Record<UnknownCondition, string> = {
  range: '距離',
  budget: '予算',
  area: 'エリア',
};

/** 復元できなかった項目の案内。「エリアを選び直してください」のように、その項目だけを出す */
export function unknownMessage(unknown: UnknownCondition[]): string {
  return `${unknown.map((u) => UNKNOWN_LABELS[u]).join('と')}を選び直してください`;
}

export function useRestoredConditions(params: SearchRouteParams): RestoreResult {
  const key = JSON.stringify(params);
  // パラメータの中身が変わったときだけ作り直す
  const restored = useMemo(() => conditionsFromRoute(params), [key]);
  const withArea = restored?.mode === 'area' && restored.middleArea !== undefined;
  const large = useAreas('large', undefined, withArea);
  const middle = useAreas('middle', restored?.largeArea, withArea);
  const small = useAreas('small', restored?.middleArea, withArea && restored?.smallArea !== undefined);

  return useMemo((): RestoreResult => {
    if (!restored) return { status: 'none' };
    if (large.isLoading || middle.isLoading || small.isLoading) return { status: 'loading' };

    const unknown = [...restored.unknown];
    let largeArea: Area | undefined;
    let middleArea: Area | undefined;
    let smallArea: Area | undefined;
    if (withArea) {
      // マスタを取れなかったときや、マスタにないコードのときは、エリアを選び直してもらう
      largeArea = large.data?.areas.find((a) => a.code === restored.largeArea);
      middleArea = middle.data?.areas.find((a) => a.code === restored.middleArea);
      if (!largeArea || !middleArea) {
        largeArea = undefined;
        middleArea = undefined;
        unknown.push('area');
      } else if (restored.smallArea) {
        smallArea = small.data?.areas.find((a) => a.code === restored.smallArea);
        if (!smallArea) unknown.push('area');
      }
    }
    return {
      status: 'ready',
      conditions: {
        mode: restored.mode,
        range: restored.range,
        largeArea,
        middleArea,
        smallArea,
        budgetLimit: restored.budgetLimit,
        filters: restored.filters,
      },
      unknown: [...new Set(unknown)],
    };
  }, [restored, withArea, large.isLoading, large.data, middle.isLoading, middle.data, small.isLoading, small.data]);
}
