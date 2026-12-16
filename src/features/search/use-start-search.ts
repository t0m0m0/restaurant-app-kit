// 「この条件で探す」の処理。現在地で探すときは位置情報を取ってから、検索結果を開く。
// ホームと条件の変更の画面(フェーズ14)で同じものを使う
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { conditionsToRoute } from '@/lib/search-conditions';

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
  const { mode, range, largeArea, middleArea, smallArea, budgetLimit, filters } =
    useSearchConditions();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<LocationError | null>(null);

  const canSearch = mode === 'current' || middleArea !== undefined;

  /** 検索結果のルートのパラメータを作る。現在地は取り直す。取れなければ undefined */
  async function routeParams(): Promise<Record<string, string> | undefined> {
    const conditions = {
      mode,
      range,
      largeArea: largeArea?.code,
      middleArea: middleArea?.code,
      smallArea: smallArea?.code,
      budgetLimit,
      filters,
    };
    if (mode === 'area') {
      if (!middleArea) return undefined;
      return {
        ...conditionsToRoute(conditions, { label: smallArea?.name ?? middleArea.name }),
        search_id: newSearchId(),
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
      ...conditionsToRoute(conditions, {
        label: `現在地から${formatRange(range)}`,
        coords: { lat: result.lat, lng: result.lng },
      }),
      search_id: newSearchId(),
    };
  }

  /**
   * 探す。open を渡すと、検索結果の開き方をその関数に任せる
   * (条件の変更の画面から探し直すとき、条件の変更と元の一覧を履歴から外す)
   */
  async function start({ open }: { open?: (params: Record<string, string>) => void } = {}) {
    if (locating) return;
    setLocationError(null);
    const params = await routeParams();
    if (!params) return;
    if (open) open(params);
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
