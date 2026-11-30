// ブランド名での件数確認。クエリの形は src/lib/api-types.ts の BrandCountResponse のコメントを参照
//
// ブランド名は keyword と name の両方に入れる。keyword だけだと住所やキャッチにも部分一致して
// 件数が多く出るので、name(掲載店名の部分一致)で絞る。name は検索の必須条件
// (id、large_service_area、keyword、lat のどれか)に入らないので、必須条件として keyword を付ける。
// エリアや現在地では絞らず、全国の件数で判定する
import { MAX_BRANDS_PER_REQUEST, type BrandCountResponse } from '../../src/lib/api-types';
import { createTtlCache } from '../../src/lib/chain/ttl-cache';
import { callHotpepper, errorResponse } from '../../src/lib/hotpepper/client';

const MAX_BRAND_LENGTH = 100;

// ブランドごとの件数を24時間まで持つ。サーバーのインスタンスごとのメモリなので、
// インスタンスが入れ替わればもっと早く消える(24時間を超えて持つことはない)
const cache = createTtlCache<number>({ ttlMs: 24 * 60 * 60 * 1000, maxEntries: 5000 });

type ParseResult = { ok: true; brands: string[] } | { ok: false; message: string };

/** brand を取り出す。前後の空白を除き、重なりを除く。ほかのパラメータは使わない */
function parseBrands(query: URLSearchParams): ParseResult {
  const brands = [...new Set(query.getAll('brand').map((b) => b.trim()))];
  if (brands.length === 0 || brands.some((b) => b === '')) {
    return { ok: false, message: 'brand にブランド名を指定してください' };
  }
  if (brands.length > MAX_BRANDS_PER_REQUEST) {
    return { ok: false, message: `brand は${MAX_BRANDS_PER_REQUEST}個までにしてください` };
  }
  if (brands.some((b) => b.length > MAX_BRAND_LENGTH)) {
    return { ok: false, message: `brand は${MAX_BRAND_LENGTH}文字までにしてください` };
  }
  return { ok: true, brands };
}

type CountResult = { ok: true; count: number } | { ok: false; response: Response };

async function countBrand(brand: string): Promise<CountResult> {
  const cached = cache.get(brand);
  if (cached !== undefined) return { ok: true, count: cached };

  const result = await callHotpepper('gourmet/v1', { keyword: brand, name: brand, count: '1' });
  if (!result.ok) return result;

  const count = Number(result.results.results_available);
  if (!Number.isFinite(count) || count < 0) {
    return { ok: false, response: errorResponse(502, 'upstream_error', '店舗情報を取得できませんでした') };
  }
  cache.set(brand, count);
  return { ok: true, count };
}

export async function GET(request: Request): Promise<Response> {
  const parsed = parseBrands(new URL(request.url).searchParams);
  if (!parsed.ok) return errorResponse(400, 'bad_request', parsed.message);

  const results = await Promise.all(parsed.brands.map(countBrand));

  // 件数を取れなかったブランドは入れない。次の検索でまた確かめる
  const counts: BrandCountResponse['counts'] = [];
  results.forEach((result, i) => {
    if (result.ok) counts.push({ brand: parsed.brands[i], count: result.count });
  });
  if (counts.length === 0) {
    const failed = results.find((r): r is Extract<CountResult, { ok: false }> => !r.ok);
    if (failed) return failed.response;
  }

  const body: BrandCountResponse = { counts };
  return Response.json(body);
}
