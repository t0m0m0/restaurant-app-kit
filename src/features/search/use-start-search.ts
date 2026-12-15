// 「この条件で探す」の処理。現在地で探すときは位置情報を取ってから、検索結果を開く。
// ホームと条件の変更の画面(フェーズ14)で同じものを使う
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { filtersToRoute } from '@/lib/search-conditions';

import { useSearchConditions } from './conditions';
import { formatRange } from './format';
import { getCurrentCoords } from './location';
import { newSearchId } from './use-filtered-search';

export type LocationError = 'denied' | 'unavailable';

// Web ではアプリから設定を開けないので、ブラウザでの許可を案内する
export const LOCATION_ERRORS: Record<LocationError, string> = {
  denied:
    process.env.EXPO_OS === 'web'
      ? '位置情報の利用が許可されていません。ブラウザのアドレスバーの横にあるサイトの設定で位置情報を許可するか、エリアを選んで探してください。'
      : '位置情報の利用が許可されていません。設定で許可するか、エリアを選んで探してください。',
  unavailable: '現在地を取得できませんでした。少し待ってから試すか、エリアを選んで探してください。',
};

export function useStartSearch() {
  const router = useRouter();
  const { mode, range, middleArea, smallArea, budgetLimit, filters } =
    useSearchConditions();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<LocationError | null>(null);

  const canSearch = mode === 'current' || middleArea !== undefined;

  /** 検索結果のルートのパラメータを作る。現在地は取り直す。取れなければ undefined */
  async function routeParams(): Promise<Record<string, string> | undefined> {
    const common = {
      ...(budgetLimit === null ? {} : { budget: String(budgetLimit) }),
      ...filtersToRoute(filters),
      search_id: newSearchId(),
    };
    if (mode === 'area') {
      if (!middleArea) return undefined;
      return {
        middle_area: middleArea.code,
        ...(smallArea ? { small_area: smallArea.code } : {}),
        label: smallArea?.name ?? middleArea.name,
        ...common,
      };
    }
    setLocating(true);
    const result = await getCurrentCoords();
    setLocating(false);
    if (!result.ok) {
      setLocationError(result.reason);
      // iOS は accessibilityLiveRegion が効かないので、読み上げを明示する
      AccessibilityInfo.announceForAccessibility(LOCATION_ERRORS[result.reason]);
      return undefined;
    }
    return {
      lat: String(result.lat),
      lng: String(result.lng),
      range: String(range),
      label: `現在地から${formatRange(range)}`,
      ...common,
    };
  }

  /** 探す。replace なら今の画面を検索結果に置き換える(条件の変更から探し直すとき) */
  async function start({ replace = false }: { replace?: boolean } = {}) {
    if (locating) return;
    setLocationError(null);
    const params = await routeParams();
    if (!params) return;
    if (replace) router.replace({ pathname: '/results', params });
    else router.push({ pathname: '/results', params });
  }

  return {
    canSearch,
    locating,
    locationError,
    clearLocationError: () => setLocationError(null),
    start,
  };
}
