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
  throw new Error('not implemented');
}
