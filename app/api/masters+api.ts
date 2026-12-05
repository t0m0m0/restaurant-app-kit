// ジャンル、クレジットカード、特集のマスタのプロキシ。クエリの形は src/lib/api-types.ts の MastersResponse を参照
import { MASTER_KINDS, type MasterKind, type MastersResponse } from '../../src/lib/api-types';
import { callHotpepper, errorResponse } from '../../src/lib/hotpepper/client';

function isKind(value: string | null): value is MasterKind {
  return value !== null && (MASTER_KINDS as readonly string[]).includes(value);
}

function toItems(raw: unknown): MastersResponse['items'] {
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
  const kind = new URL(request.url).searchParams.get('kind');
  if (!isKind(kind)) {
    return errorResponse(400, 'bad_request', 'kind は genre、credit_card、special のどれかで指定してください');
  }

  // ホットペッパーのマスタ名は kind と同じ(genre/v1 の結果は results.genre に入る)
  const result = await callHotpepper(`${kind}/v1`, {});
  if (!result.ok) return result.response;

  const body: MastersResponse = { items: toItems(result.results[kind]) };
  return Response.json(body);
}
