// 検索プロキシ。クエリの形は src/lib/api-types.ts の SearchResponse のコメントを参照
import {
  DEFAULT_RANGE_METERS,
  RANGE_METERS,
  type RangeMeters,
  type SearchResponse,
} from '../../src/lib/api-types';
import { parseSearchFilters } from '../../src/lib/search-conditions';
import { callHotpepper, errorResponse } from '../../src/lib/hotpepper/client';
import { toShops } from '../../src/lib/hotpepper/map-shop';

const PAGE_SIZE = 100;

/** メートルをホットペッパーの range(1〜5)に変換する */
function toRangeCode(meters: RangeMeters): string {
  return String(RANGE_METERS.indexOf(meters) + 1);
}

function isNumeric(value: string): boolean {
  return value.trim() !== '' && Number.isFinite(Number(value));
}

type ParseResult = { ok: true; params: Record<string, string> } | { ok: false; message: string };

/** クライアントのクエリをホットペッパーのクエリに変換する。予算や key など、決めた条件にない値は使わない */
function toUpstreamParams(query: URLSearchParams): ParseResult {
  const params: Record<string, string> = { count: String(PAGE_SIZE) };

  const startRaw = query.get('start');
  if (startRaw === null) {
    params.start = '1';
  } else if (/^\d+$/.test(startRaw) && Number(startRaw) >= 1) {
    params.start = String(Number(startRaw));
  } else {
    return { ok: false, message: 'start は1以上の整数で指定してください' };
  }

  // 絞り込み条件(ジャンル、こだわり、キーワードなど)。形を検査して、決めた名前だけを渡す
  const filters = parseSearchFilters(query);
  if (!filters.ok) return { ok: false, message: filters.message };
  Object.assign(params, filters.params);

  const lat = query.get('lat');
  const lng = query.get('lng');
  if (lat !== null || lng !== null) {
    if (lat === null || lng === null || !isNumeric(lat) || !isNumeric(lng)) {
      return { ok: false, message: '現在地は lat と lng を数値で指定してください' };
    }
    const rangeRaw = query.get('range');
    const meters = rangeRaw === null ? DEFAULT_RANGE_METERS : Number(rangeRaw);
    if (!(RANGE_METERS as readonly number[]).includes(meters)) {
      return { ok: false, message: `range は ${RANGE_METERS.join(', ')} のどれかで指定してください` };
    }
    params.lat = lat;
    params.lng = lng;
    params.range = toRangeCode(meters as RangeMeters);
    // order は渡さない。現在地検索ではAPIが距離順に、エリア検索ではおすすめ順に並べる(フェーズ11)
    return { ok: true, params };
  }

  let hasArea = false;
  for (const name of ['large_area', 'middle_area', 'small_area'] as const) {
    const value = query.get(name);
    if (value) {
      params[name] = value;
      hasArea = true;
    }
  }
  if (!hasArea) {
    return { ok: false, message: '現在地(lat, lng)かエリアを指定してください' };
  }
  return { ok: true, params };
}

export async function GET(request: Request): Promise<Response> {
  const parsed = toUpstreamParams(new URL(request.url).searchParams);
  if (!parsed.ok) return errorResponse(400, 'bad_request', parsed.message);

  const result = await callHotpepper('gourmet/v1', parsed.params);
  if (!result.ok) return result.response;

  const { results } = result;
  const body: SearchResponse = {
    shops: toShops(results.shop),
    resultsAvailable: Number(results.results_available) || 0,
    resultsReturned: Number(results.results_returned) || 0,
    resultsStart: Number(results.results_start) || 1,
  };
  return Response.json(body);
}
