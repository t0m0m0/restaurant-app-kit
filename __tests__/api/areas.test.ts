import { GET } from '../../app/api/areas+api';
import errorFixture from '../../src/lib/hotpepper/__fixtures__/gourmet-error.json';
import largeAreaFixture from '../../src/lib/hotpepper/__fixtures__/large-area.json';
import middleAreaFixture from '../../src/lib/hotpepper/__fixtures__/middle-area.json';
import smallAreaFixture from '../../src/lib/hotpepper/__fixtures__/small-area.json';
import type { ApiErrorBody, AreasResponse } from '../../src/lib/types';

const API_KEY = 'test-secret-key-0123456789';
const BASE = 'https://webservice.recruit.co.jp/hotpepper';

let fetchMock: jest.Mock;
const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function areas(query: string): Promise<Response> {
  return GET(new Request(`http://localhost/api/areas?${query}`));
}

function calledUrl(callIndex = 0): URL {
  const arg = fetchMock.mock.calls[callIndex][0];
  if (typeof arg === 'string') return new URL(arg);
  if (arg instanceof URL) return arg;
  return new URL((arg as Request).url);
}

beforeEach(() => {
  process.env.HOTPEPPER_API_KEY = API_KEY;
  fetchMock = jest.fn();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.HOTPEPPER_API_KEY;
});

describe('大エリア', () => {
  beforeEach(() => fetchMock.mockImplementation(async () => jsonResponse(largeAreaFixture)));

  test('大エリアマスタAPIを key と format=json で呼ぶ', async () => {
    await areas('level=large');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = calledUrl();
    expect(`${url.origin}${url.pathname}`).toBe(`${BASE}/large_area/v1/`);
    expect(url.searchParams.get('key')).toBe(API_KEY);
    expect(url.searchParams.get('format')).toBe('json');
  });

  test('大エリアの一覧を code と name で返す', async () => {
    const res = await areas('level=large');
    expect(res.status).toBe(200);
    const body = (await res.json()) as AreasResponse;
    expect(body.areas).toEqual([
      { code: 'Z011', name: '東京' },
      { code: 'Z012', name: '神奈川' },
    ]);
  });
});

describe('中エリア', () => {
  beforeEach(() => fetchMock.mockImplementation(async () => jsonResponse(middleAreaFixture)));

  test('中エリアマスタAPIを、選んだ大エリアで絞って呼ぶ', async () => {
    await areas('level=middle&large_area=Z011');
    const url = calledUrl();
    expect(`${url.origin}${url.pathname}`).toBe(`${BASE}/middle_area/v1/`);
    expect(url.searchParams.get('key')).toBe(API_KEY);
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.get('large_area')).toBe('Z011');
  });

  test('中エリアの一覧を code と name で返す', async () => {
    const res = await areas('level=middle&large_area=Z011');
    expect(res.status).toBe(200);
    const body = (await res.json()) as AreasResponse;
    expect(body.areas).toEqual([
      { code: 'Y055', name: '新宿' },
      { code: 'Y005', name: '銀座・有楽町・新橋・築地・月島' },
    ]);
  });
});

describe('小エリア', () => {
  beforeEach(() => fetchMock.mockImplementation(async () => jsonResponse(smallAreaFixture)));

  test('小エリアマスタAPIを、選んだ中エリアで絞って呼ぶ', async () => {
    await areas('level=small&middle_area=Y055');
    const url = calledUrl();
    expect(`${url.origin}${url.pathname}`).toBe(`${BASE}/small_area/v1/`);
    expect(url.searchParams.get('key')).toBe(API_KEY);
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.get('middle_area')).toBe('Y055');
  });

  test('小エリアの一覧を code と name で返す', async () => {
    const res = await areas('level=small&middle_area=Y055');
    expect(res.status).toBe(200);
    const body = (await res.json()) as AreasResponse;
    expect(body.areas).toEqual([
      { code: 'X005', name: '新宿東口' },
      { code: 'X006', name: '新宿西口' },
    ]);
  });
});

test('一覧が空なら空の配列を返す', async () => {
  fetchMock.mockResolvedValueOnce(
    jsonResponse({ results: { api_version: '1.30', results_available: 0, results_returned: '0', results_start: 1 } }),
  );
  const res = await areas('level=small&middle_area=Y999');
  expect(res.status).toBe(200);
  const body = (await res.json()) as AreasResponse;
  expect(body.areas).toEqual([]);
});

describe('指定が不正なとき', () => {
  test.each([
    ['level がない', ''],
    ['level が想定外', 'level=prefecture'],
    ['中エリアなのに大エリアがない', 'level=middle'],
    ['小エリアなのに中エリアがない', 'level=small'],
  ])('%s: 400 invalid_request を返し、ホットペッパーを呼ばない', async (_label, query) => {
    const res = await areas(query);
    expect(res.status).toBe(400);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('invalid_request');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('ホットペッパーがエラーを返したとき', () => {
  test('エラーのレスポンスは 502 upstream_error にして、エラーコードを付ける', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(errorFixture));
    const res = await areas('level=large');
    expect(res.status).toBe(502);
    const body = (await res.json()) as ApiErrorBody;
    expect(body).toEqual({
      error: { code: 'upstream_error', message: expect.any(String), upstreamCode: 2000 },
    });
  });

  test('通信に失敗したら 502 upstream_error', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    const res = await areas('level=large');
    expect(res.status).toBe(502);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('upstream_error');
  });
});

test('サーバーに APIキーがないときは 500 server_misconfigured', async () => {
  delete process.env.HOTPEPPER_API_KEY;
  const res = await areas('level=large');
  expect(res.status).toBe(500);
  const body = (await res.json()) as ApiErrorBody;
  expect(body.error.code).toBe('server_misconfigured');
  expect(fetchMock).not.toHaveBeenCalled();
});

describe('APIキーをレスポンスに含めない', () => {
  async function responseText(res: Response): Promise<string> {
    const headers = [...res.headers.entries()].map(([k, v]) => `${k}: ${v}`).join('\n');
    return `${headers}\n${await res.text()}`;
  }

  test.each([
    ['大エリア', 'level=large', largeAreaFixture],
    ['中エリア', 'level=middle&large_area=Z011', middleAreaFixture],
    ['小エリア', 'level=small&middle_area=Y055', smallAreaFixture],
  ])('%s の成功時', async (_label, query, fixture) => {
    fetchMock.mockResolvedValueOnce(jsonResponse(fixture));
    const text = await responseText(await areas(query));
    expect(text).not.toContain(API_KEY);
  });

  test('ホットペッパーのエラーメッセージにキーが含まれていても返さない', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ results: { error: [{ code: 2000, message: `invalid key: ${API_KEY}` }] } }),
    );
    const text = await responseText(await areas('level=large'));
    expect(text).not.toContain(API_KEY);
  });

  test('通信エラーのメッセージにリクエストURL(キー入り)が含まれていても返さない', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError(`fetch failed: ${BASE}/large_area/v1/?key=${API_KEY}`));
    const text = await responseText(await areas('level=large'));
    expect(text).not.toContain(API_KEY);
  });
});
