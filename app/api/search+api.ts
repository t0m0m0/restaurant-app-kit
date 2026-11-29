import { callHotpepper, errorResponse, ProxyError, toCount } from '../../src/lib/hotpepper/client';
import { toShop } from '../../src/lib/hotpepper/convert';
import type { HpGourmetResponse } from '../../src/lib/hotpepper/types';
import type { SearchRadius, SearchResponse, Shop } from '../../src/lib/types';

const RANGE_BY_RADIUS: Record<SearchRadius, string> = { 300: '1', 500: '2', 1000: '3', 2000: '4', 3000: '5' };
const DEFAULT_RADIUS: SearchRadius = 1000;
const PAGE_SIZE = '100';

type Gourmet = NonNullable<HpGourmetResponse['results']>;

/** クライアントの条件をホットペッパーのパラメータにする。不正なら文字列でエラー理由を返す */
function toHotpepperParams(query: URLSearchParams): Record<string, string> | string {
  const startRaw = query.get('start') ?? '1';
  if (!/^[1-9]\d*$/.test(startRaw)) return 'start は1以上の整数で指定してください';
  const params: Record<string, string> = { count: PAGE_SIZE, start: startRaw };

  const lat = query.get('lat');
  const lng = query.get('lng');
  const areas = (['large_area', 'middle_area', 'small_area'] as const).filter((name) => query.get(name));
  const hasLocation = lat !== null || lng !== null;

  if (hasLocation && areas.length > 0) return '現在地とエリアは同時に指定できません';

  if (hasLocation) {
    if (lat === null || lng === null) return 'lat と lng を両方指定してください';
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (lat.trim() === '' || lng.trim() === '' || !Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      return 'lat と lng は数値で指定してください';
    }
    const radius = Number(query.get('radius') ?? DEFAULT_RADIUS) as SearchRadius;
    const range = RANGE_BY_RADIUS[radius];
    if (!range) return 'radius は 300 / 500 / 1000 / 2000 / 3000 のどれかで指定してください';
    return { ...params, lat: String(latNum), lng: String(lngNum), range };
  }

  if (areas.length === 0) return '現在地かエリアを指定してください';
  for (const name of areas) params[name] = query.get(name)!;
  return params;
}

/**
 * GET /api/search ホットペッパーのグルメサーチAPIへのプロキシ。
 *
 * クエリパラメータ
 * - 現在地: lat, lng, radius(メートル。300 / 500 / 1000 / 2000 / 3000。省略時 1000)
 * - エリア: large_area, middle_area, small_area(1つ以上)
 * - start: 取得開始位置(1以上の整数。省略時 1)
 * 現在地とエリアは同時に指定できない。予算では絞らない(budget は転送しない)。
 *
 * 成功: 200 SearchResponse / 失敗: ApiErrorBody(src/lib/types.ts)
 */
export async function GET(request: Request): Promise<Response> {
  const params = toHotpepperParams(new URL(request.url).searchParams);
  if (typeof params === 'string') return errorResponse('invalid_request', params);

  try {
    const results = await callHotpepper<Gourmet>('gourmet', params);
    const shops = (Array.isArray(results.shop) ? results.shop : [])
      .map(toShop)
      .filter((shop): shop is Shop => shop !== null);
    const body: SearchResponse = {
      shops,
      resultsAvailable: toCount(results.results_available, shops.length),
      resultsReturned: toCount(results.results_returned, shops.length),
      resultsStart: toCount(results.results_start, Number(params.start)),
    };
    return Response.json(body);
  } catch (e) {
    if (e instanceof ProxyError) return e.toResponse();
    return errorResponse('upstream_error', '検索に失敗しました');
  }
}
