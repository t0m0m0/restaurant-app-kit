import { callHotpepper, errorResponse, ProxyError, type HotpepperApi } from '../../src/lib/hotpepper/client';
import type { HpCodeName, HpResultsBase } from '../../src/lib/hotpepper/types';
import type { Area, AreasResponse } from '../../src/lib/types';

type Level = 'large' | 'middle' | 'small';

/** level ごとに、呼ぶAPI(結果の配列のキーと同じ名前)と、必須の親エリアのパラメータ */
const LEVELS: Record<Level, { api: HotpepperApi; parent: string | null }> = {
  large: { api: 'large_area', parent: null },
  middle: { api: 'middle_area', parent: 'large_area' },
  small: { api: 'small_area', parent: 'middle_area' },
};

function isLevel(value: string | null): value is Level {
  return value !== null && Object.hasOwn(LEVELS, value);
}

function toAreas(list: unknown): Area[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((item: HpCodeName | null) => ({
      code: typeof item?.code === 'string' ? item.code : '',
      name: typeof item?.name === 'string' ? item.name : '',
    }))
    .filter((area) => area.code !== '');
}

/**
 * GET /api/areas エリアマスタのプロキシ。
 *
 * クエリパラメータ
 * - level=large: 大エリアの一覧
 * - level=middle&large_area=Z011: その大エリアの中エリアの一覧
 * - level=small&middle_area=Y055: その中エリアの小エリアの一覧
 *
 * 成功: 200 AreasResponse / 失敗: ApiErrorBody(src/lib/types.ts)
 */
export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const level = query.get('level');
  if (!isLevel(level)) return errorResponse('invalid_request', 'level は large / middle / small のどれかで指定してください');

  const { api, parent } = LEVELS[level];
  const params: Record<string, string> = {};
  if (parent) {
    const value = query.get(parent);
    if (!value) return errorResponse('invalid_request', `${parent} を指定してください`);
    params[parent] = value;
  }

  try {
    const results = await callHotpepper<HpResultsBase & Record<string, unknown>>(api, params);
    const body: AreasResponse = { areas: toAreas(results[api]) };
    return Response.json(body);
  } catch (e) {
    if (e instanceof ProxyError) return e.toResponse();
    return errorResponse('upstream_error', 'エリアの取得に失敗しました');
  }
}
