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
  throw new Error('not implemented');
}
