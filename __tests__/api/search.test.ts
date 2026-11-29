import { GET } from '../../app/api/search+api';
import errorFixture from '../../src/lib/hotpepper/__fixtures__/gourmet-error.json';
import searchFixture from '../../src/lib/hotpepper/__fixtures__/gourmet-search.json';
import type { ApiErrorBody, SearchResponse } from '../../src/lib/types';

const API_KEY = 'test-secret-key-0123456789';
const GOURMET_ENDPOINT = 'https://webservice.recruit.co.jp/hotpepper/gourmet/v1/';

let fetchMock: jest.Mock;
const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function search(query: string): Promise<Response> {
  return GET(new Request(`http://localhost/api/search?${query}`));
}

/** fetch に渡された URL を取り出す(文字列、URL、Request のどれで渡されてもよい) */
function calledUrl(callIndex = 0): URL {
  const arg = fetchMock.mock.calls[callIndex][0];
  if (typeof arg === 'string') return new URL(arg);
  if (arg instanceof URL) return arg;
  return new URL((arg as Request).url);
}

beforeEach(() => {
  process.env.HOTPEPPER_API_KEY = API_KEY;
  fetchMock = jest.fn(async () => jsonResponse(searchFixture));
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.HOTPEPPER_API_KEY;
});

describe('検索条件をホットペッパーのクエリパラメータに変換する', () => {
  test('グルメサーチAPIを key、format=json、count=100 で呼ぶ', async () => {
    await search('large_area=Z011');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = calledUrl();
    expect(`${url.origin}${url.pathname}`).toBe(GOURMET_ENDPOINT);
    expect(url.searchParams.get('key')).toBe(API_KEY);
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.get('count')).toBe('100');
  });

  test('start を省略すると start=1', async () => {
    await search('large_area=Z011');
    expect(calledUrl().searchParams.get('start')).toBe('1');
  });

  test('start を指定するとそのページから取る', async () => {
    await search('large_area=Z011&start=101');
    expect(calledUrl().searchParams.get('start')).toBe('101');
  });

  test('現在地は lat / lng をそのまま渡す', async () => {
    await search('lat=35.6812&lng=139.7671&radius=1000');
    const params = calledUrl().searchParams;
    expect(Number(params.get('lat'))).toBe(35.6812);
    expect(Number(params.get('lng'))).toBe(139.7671);
  });

  test.each([
    [300, '1'],
    [500, '2'],
    [1000, '3'],
    [2000, '4'],
    [3000, '5'],
  ])('範囲 %im は range=%s', async (radius, range) => {
    await search(`lat=35.6812&lng=139.7671&radius=${radius}`);
    expect(calledUrl().searchParams.get('range')).toBe(range);
  });

  test('範囲を省略すると 1km(range=3)', async () => {
    await search('lat=35.6812&lng=139.7671');
    expect(calledUrl().searchParams.get('range')).toBe('3');
  });

  test('現在地検索ではエリアのパラメータを付けない', async () => {
    await search('lat=35.6812&lng=139.7671&radius=500');
    const params = calledUrl().searchParams;
    expect(params.has('large_area')).toBe(false);
    expect(params.has('middle_area')).toBe(false);
    expect(params.has('small_area')).toBe(false);
  });

  test('大エリアだけを指定すると large_area だけを付ける', async () => {
    await search('large_area=Z011');
    const params = calledUrl().searchParams;
    expect(params.get('large_area')).toBe('Z011');
    expect(params.has('middle_area')).toBe(false);
    expect(params.has('small_area')).toBe(false);
  });

  test('大エリアと中エリアを指定すると両方を付ける', async () => {
    await search('large_area=Z011&middle_area=Y055');
    const params = calledUrl().searchParams;
    expect(params.get('large_area')).toBe('Z011');
    expect(params.get('middle_area')).toBe('Y055');
    expect(params.has('small_area')).toBe(false);
  });

  test('小エリアまで指定すると3つとも付ける', async () => {
    await search('large_area=Z011&middle_area=Y055&small_area=X005');
    const params = calledUrl().searchParams;
    expect(params.get('large_area')).toBe('Z011');
    expect(params.get('middle_area')).toBe('Y055');
    expect(params.get('small_area')).toBe('X005');
  });

  test('エリア検索では lat / lng / range を付けない', async () => {
    await search('large_area=Z011&middle_area=Y055');
    const params = calledUrl().searchParams;
    expect(params.has('lat')).toBe(false);
    expect(params.has('lng')).toBe(false);
    expect(params.has('range')).toBe(false);
  });

  test('budget は付けない(クライアントが送ってきても転送しない)', async () => {
    await search('large_area=Z011&budget=B002');
    expect(calledUrl().searchParams.has('budget')).toBe(false);
    await search('lat=35.6812&lng=139.7671&budget=B002');
    expect(calledUrl(1).searchParams.has('budget')).toBe(false);
  });

  test('クライアントが key や count を送ってきても上書きされない', async () => {
    await search('large_area=Z011&key=evil&count=1&format=xml');
    const params = calledUrl().searchParams;
    expect(params.getAll('key')).toEqual([API_KEY]);
    expect(params.getAll('count')).toEqual(['100']);
    expect(params.getAll('format')).toEqual(['json']);
  });

  test('想定外のパラメータは転送しない', async () => {
    await search('large_area=Z011&keyword=居酒屋&free_food=1');
    const params = calledUrl().searchParams;
    expect(params.has('keyword')).toBe(false);
    expect(params.has('free_food')).toBe(false);
  });
});

describe('成功時のレスポンス', () => {
  test('店を Shop 型に変換し、件数を返す', async () => {
    const res = await search('large_area=Z011');
    expect(res.status).toBe(200);
    const body = (await res.json()) as SearchResponse;
    expect(body.resultsAvailable).toBe(245);
    expect(body.resultsStart).toBe(1);
    expect(body.resultsReturned).toBe(3);
    expect(body.shops[0]).toMatchObject({
      id: 'J001234567',
      name: '炭火焼鳥 とり源 新宿東口店',
      genre: { code: 'G001', name: '居酒屋', catch: '炭火で焼く備長炭の焼鳥' },
      budget: { code: 'B002', name: '2001～3000円', average: '2500円' },
      url: 'https://www.hotpepper.jp/strJ001234567/?vos=nhppalsa000016',
    });
  });

  test('id のない店は返さず、欠けた項目のある店は返す', async () => {
    const res = await search('large_area=Z011');
    const body = (await res.json()) as SearchResponse;
    expect(body.shops.map((s) => s.id)).toEqual(['J001234567', 'J000000002']);
  });

  test('shop がない(0件)ときは空の配列を返す', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ results: { api_version: '1.30', results_available: 0, results_returned: '0', results_start: 1 } }),
    );
    const res = await search('large_area=Z011');
    expect(res.status).toBe(200);
    const body = (await res.json()) as SearchResponse;
    expect(body.shops).toEqual([]);
    expect(body.resultsAvailable).toBe(0);
  });
});

describe('検索条件が不正なとき', () => {
  test.each([
    ['場所の指定がない', ''],
    ['lat だけ', 'lat=35.6812'],
    ['lng だけ', 'lng=139.7671'],
    ['lat が数値でない', 'lat=abc&lng=139.7671'],
    ['範囲が選択肢にない', 'lat=35.6812&lng=139.7671&radius=750'],
    ['現在地とエリアを両方指定', 'lat=35.6812&lng=139.7671&large_area=Z011'],
    ['start が 0', 'large_area=Z011&start=0'],
    ['start が整数でない', 'large_area=Z011&start=abc'],
  ])('%s: 400 invalid_request を返し、ホットペッパーを呼ばない', async (_label, query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('invalid_request');
    expect(typeof body.error.message).toBe('string');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('ホットペッパーがエラーを返したとき', () => {
  test('エラーのレスポンス(HTTP 200)は 502 upstream_error にして、エラーコードを付ける', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(errorFixture));
    const res = await search('large_area=Z011');
    expect(res.status).toBe(502);
    const body = (await res.json()) as ApiErrorBody;
    expect(body).toEqual({
      error: { code: 'upstream_error', message: expect.any(String), upstreamCode: 2000 },
    });
  });

  test('error が配列でなく単一のオブジェクトでも同じ形で返す', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ results: { api_version: '1.30', error: { code: 3000, message: '不正なパラメータです' } } }),
    );
    const res = await search('large_area=Z011');
    expect(res.status).toBe(502);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('upstream_error');
    expect(body.error.upstreamCode).toBe(3000);
  });

  test('HTTP エラーは 502 upstream_error', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Service Unavailable', { status: 503 }));
    const res = await search('large_area=Z011');
    expect(res.status).toBe(502);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('upstream_error');
  });

  test('JSON として読めないレスポンスは 502 upstream_error', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>maintenance</html>', { status: 200 }));
    const res = await search('large_area=Z011');
    expect(res.status).toBe(502);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('upstream_error');
  });

  test('通信に失敗したら 502 upstream_error', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    const res = await search('large_area=Z011');
    expect(res.status).toBe(502);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('upstream_error');
  });
});

describe('サーバーに APIキーがないとき', () => {
  test('500 server_misconfigured を返し、ホットペッパーを呼ばない', async () => {
    delete process.env.HOTPEPPER_API_KEY;
    const res = await search('large_area=Z011');
    expect(res.status).toBe(500);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('server_misconfigured');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('APIキーをレスポンスに含めない', () => {
  async function responseText(res: Response): Promise<string> {
    const headers = [...res.headers.entries()].map(([k, v]) => `${k}: ${v}`).join('\n');
    return `${headers}\n${await res.text()}`;
  }

  test('成功時', async () => {
    const text = await responseText(await search('large_area=Z011'));
    expect(text).not.toContain(API_KEY);
  });

  test('ホットペッパーのエラーメッセージにキーが含まれていても返さない', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ results: { error: [{ code: 2000, message: `invalid key: ${API_KEY}` }] } }),
    );
    const text = await responseText(await search('large_area=Z011'));
    expect(text).not.toContain(API_KEY);
  });

  test('通信エラーのメッセージにリクエストURL(キー入り)が含まれていても返さない', async () => {
    fetchMock.mockRejectedValueOnce(
      new TypeError(`fetch failed: ${GOURMET_ENDPOINT}?key=${API_KEY}&format=json`),
    );
    const text = await responseText(await search('large_area=Z011'));
    expect(text).not.toContain(API_KEY);
  });

  test('検索条件が不正なとき', async () => {
    const text = await responseText(await search(''));
    expect(text).not.toContain(API_KEY);
  });
});
