import { GET } from '../../app/api/shop+api';
import type { ApiErrorBody, ShopResponse } from '../../src/lib/api-types';
import searchFixture from '../../src/lib/hotpepper/__fixtures__/gourmet-search.json';
import emptyFixture from '../../src/lib/hotpepper/__fixtures__/gourmet-search-empty.json';
import errorAuthFixture from '../../src/lib/hotpepper/__fixtures__/error-auth.json';
import errorParamFixture from '../../src/lib/hotpepper/__fixtures__/error-param.json';

const API_KEY = 'test-secret-key-0123456789';
const SHOP_ID = 'J000000001';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** 店舗IDで1件だけ当たったときのグルメサーチのレスポンス */
const oneShopFixture = {
  results: {
    ...searchFixture.results,
    results_available: 1,
    results_returned: '1',
    shop: [searchFixture.results.shop[0]],
  },
};

let fetchMock: jest.SpyInstance;
const originalKey = process.env.HOTPEPPER_API_KEY;

beforeEach(() => {
  process.env.HOTPEPPER_API_KEY = API_KEY;
  fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(oneShopFixture));
});

afterEach(() => {
  fetchMock.mockRestore();
  if (originalKey === undefined) {
    delete process.env.HOTPEPPER_API_KEY;
  } else {
    process.env.HOTPEPPER_API_KEY = originalKey;
  }
});

function getShop(query: string): Promise<Response> {
  return GET(new Request(`http://localhost:8081/api/shop?${query}`));
}

/** ホットペッパーに送ったリクエストのURL */
function upstreamUrl(callIndex = 0): URL {
  expect(fetchMock).toHaveBeenCalled();
  const input = fetchMock.mock.calls[callIndex][0];
  const href = input instanceof Request ? input.url : String(input);
  return new URL(href);
}

async function responseText(res: Response): Promise<string> {
  const headers = JSON.stringify([...res.headers.entries()]);
  return headers + (await res.text());
}

describe('GET /api/shop: クエリパラメータへの変換', () => {
  test('グルメサーチAPIを、店舗IDを id に入れ、format=json と APIキー付きで呼ぶ', async () => {
    await getShop(`id=${SHOP_ID}`);

    const url = upstreamUrl();
    expect(url.hostname).toBe('webservice.recruit.co.jp');
    expect(url.pathname).toBe('/hotpepper/gourmet/v1/');
    expect(url.searchParams.get('id')).toBe(SHOP_ID);
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.get('key')).toBe(API_KEY);
  });

  test('ほかの検索条件は付けない(クライアントが送ってきても使わない)', async () => {
    await getShop(`id=${SHOP_ID}&lat=35.6909&lng=139.7033&middle_area=Y055&keyword=居酒屋&start=5`);

    const names = [...new Set(upstreamUrl().searchParams.keys())].sort();
    expect(names).toEqual(['format', 'id', 'key']);
  });

  test('クライアントが key を送ってきても上書きされず、サーバーのキーを使う', async () => {
    await getShop(`id=${SHOP_ID}&key=attacker-key`);

    expect(upstreamUrl().searchParams.getAll('key')).toEqual([API_KEY]);
  });
});

describe('GET /api/shop: 成功時のレスポンス', () => {
  test('店を Shop 型にして返す', async () => {
    const res = await getShop(`id=${SHOP_ID}`);

    expect(res.status).toBe(200);
    const body = (await res.json()) as ShopResponse;
    expect(body.shop.id).toBe(SHOP_ID);
    expect(body.shop.name).toBe('居酒屋 テスト 新宿東口店');
    expect(body.shop.url).toBe('https://www.hotpepper.jp/strJ000000001/');
  });

  test('該当する店がないとき 404 と not_found を返す', async () => {
    fetchMock.mockResolvedValue(jsonResponse(emptyFixture));

    const res = await getShop('id=J999999999');

    expect(res.status).toBe(404);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('not_found');
    expect(typeof body.error.message).toBe('string');
  });
});

describe('GET /api/shop: 不正なクエリ', () => {
  test.each([
    ['id がない', ''],
    ['id が空', 'id='],
    ['J で始まらない', 'id=000000001'],
    ['J のあとが数字でない', 'id=J00000000a'],
    ['複数の店舗ID(カンマ区切り)', 'id=J000000001,J000000002'],
  ])('%s: 400 と bad_request を返し、ホットペッパーを呼ばない', async (_label, query) => {
    const res = await getShop(query);

    expect(res.status).toBe(400);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('bad_request');
    expect(typeof body.error.message).toBe('string');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/shop: ホットペッパーのエラー', () => {
  test.each([
    ['認証エラー(error が配列)', errorAuthFixture],
    ['パラメータ不正(error がオブジェクト)', errorParamFixture],
  ])('%s: 502 と upstream_error を返す', async (_label, fixture) => {
    fetchMock.mockResolvedValue(jsonResponse(fixture, 200));

    const res = await getShop(`id=${SHOP_ID}`);

    expect(res.status).toBe(502);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('upstream_error');
  });

  test('通信に失敗したとき 502 と upstream_error を返す', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    const res = await getShop(`id=${SHOP_ID}`);

    expect(res.status).toBe(502);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('upstream_error');
  });

  test('APIキーが設定されていないとき 500 と server_misconfigured を返し、ホットペッパーを呼ばない', async () => {
    delete process.env.HOTPEPPER_API_KEY;

    const res = await getShop(`id=${SHOP_ID}`);

    expect(res.status).toBe(500);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('server_misconfigured');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/shop: APIキーをレスポンスに含めない', () => {
  test('成功時', async () => {
    const res = await getShop(`id=${SHOP_ID}`);

    expect(await responseText(res)).not.toContain(API_KEY);
  });

  test('該当する店がないとき', async () => {
    fetchMock.mockResolvedValue(jsonResponse(emptyFixture));

    const res = await getShop(`id=${SHOP_ID}`);

    expect(await responseText(res)).not.toContain(API_KEY);
  });

  test('ホットペッパーのエラー時', async () => {
    fetchMock.mockResolvedValue(jsonResponse(errorAuthFixture));

    const res = await getShop(`id=${SHOP_ID}`);

    expect(await responseText(res)).not.toContain(API_KEY);
  });
});
