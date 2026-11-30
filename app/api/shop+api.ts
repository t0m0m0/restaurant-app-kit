// 店舗IDで1件取るプロキシ。クエリの形は src/lib/api-types.ts の ShopResponse のコメントを参照
import type { ShopResponse } from '../../src/lib/api-types';
import { callHotpepper, errorResponse } from '../../src/lib/hotpepper/client';
import { toShops } from '../../src/lib/hotpepper/map-shop';

/** ホットペッパーの店舗ID。J のあとに数字が続く(例: J000000001) */
const SHOP_ID_PATTERN = /^J\d+$/;

export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id');
  if (id === null || !SHOP_ID_PATTERN.test(id)) {
    return errorResponse(400, 'bad_request', '店舗IDの形が正しくありません');
  }

  // 店舗ID以外の条件は付けない
  const result = await callHotpepper('gourmet/v1', { id });
  if (!result.ok) return result.response;

  const [shop] = toShops(result.results.shop);
  if (!shop) return errorResponse(404, 'not_found', 'お店が見つかりませんでした');

  const body: ShopResponse = { shop };
  return Response.json(body);
}
