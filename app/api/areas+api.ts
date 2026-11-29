// エリアマスタ(大エリア、中エリア、小エリア)のプロキシ。クエリの形は src/lib/api-types.ts の AreasResponse を参照
import type { Area, AreaLevel, AreasResponse } from '../../src/lib/api-types';
import { callHotpepper, errorResponse } from '../../src/lib/hotpepper/client';

/** level ごとの、ホットペッパーのマスタ名と、絞り込みに使う親エリアのパラメータ */
const LEVELS: Record<AreaLevel, { master: string; parent?: string }> = {
  large: { master: 'large_area' },
  middle: { master: 'middle_area', parent: 'large_area' },
  small: { master: 'small_area', parent: 'middle_area' },
};

function isLevel(value: string | null): value is AreaLevel {
  return value !== null && Object.prototype.hasOwnProperty.call(LEVELS, value);
}

function toAreas(raw: unknown): Area[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (typeof item !== 'object' || item === null) return [];
    const { code, name } = item as { code?: unknown; name?: unknown };
    return typeof code === 'string' && code !== '' && typeof name === 'string'
      ? [{ code, name }]
      : [];
  });
}

export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const level = query.get('level');
  if (!isLevel(level)) {
    return errorResponse(400, 'bad_request', 'level は large、middle、small のどれかで指定してください');
  }

  const { master, parent } = LEVELS[level];
  const params: Record<string, string> = {};
  if (parent) {
    const parentCode = query.get(parent);
    if (!parentCode) return errorResponse(400, 'bad_request', `${parent} を指定してください`);
    params[parent] = parentCode;
  }

  const result = await callHotpepper(`${master}/v1`, params);
  if (!result.ok) return result.response;

  const body: AreasResponse = { areas: toAreas(result.results[master]) };
  return Response.json(body);
}
