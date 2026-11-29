import { GET } from '../../app/api/areas+api';
import type { ApiErrorBody, AreasResponse } from '../../src/lib/api-types';
import errorAuthFixture from '../../src/lib/hotpepper/__fixtures__/error-auth.json';
import largeAreaFixture from '../../src/lib/hotpepper/__fixtures__/large-area.json';
import middleAreaFixture from '../../src/lib/hotpepper/__fixtures__/middle-area.json';
import smallAreaFixture from '../../src/lib/hotpepper/__fixtures__/small-area.json';

const API_KEY = 'test-secret-key-0123456789';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

let fetchMock: jest.SpyInstance;
const originalKey = process.env.HOTPEPPER_API_KEY;

beforeEach(() => {
  process.env.HOTPEPPER_API_KEY = API_KEY;
  fetchMock = jest.spyOn(globalThis, 'fetch');
});

afterEach(() => {
  fetchMock.mockRestore();
  if (originalKey === undefined) {
    delete process.env.HOTPEPPER_API_KEY;
  } else {
    process.env.HOTPEPPER_API_KEY = originalKey;
  }
});

function areas(query: string): Promise<Response> {
  return GET(new Request(`http://localhost:8081/api/areas?${query}`));
}

function upstreamUrl(): URL {
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const input = fetchMock.mock.calls[0][0];
  const href = input instanceof Request ? input.url : String(input);
  return new URL(href);
}

async function responseText(res: Response): Promise<string> {
  const headers = JSON.stringify([...res.headers.entries()]);
  return headers + (await res.text());
}

describe('GET /api/areas', () => {
  test('大エリアの一覧を返す', async () => {
    fetchMock.mockResolvedValue(jsonResponse(largeAreaFixture));

    const res = await areas('level=large');

    const url = upstreamUrl();
    expect(url.hostname).toBe('webservice.recruit.co.jp');
    expect(url.pathname).toBe('/hotpepper/large_area/v1/');
    expect(url.searchParams.get('key')).toBe(API_KEY);
    expect(url.searchParams.get('format')).toBe('json');

    expect(res.status).toBe(200);
    const body = (await res.json()) as AreasResponse;
    expect(body.areas).toEqual([
      { code: 'Z011', name: '東京' },
      { code: 'Z012', name: '神奈川' },
    ]);
  });

  test('大エリアを指定して中エリアの一覧を返す', async () => {
    fetchMock.mockResolvedValue(jsonResponse(middleAreaFixture));

    const res = await areas('level=middle&large_area=Z011');

    const url = upstreamUrl();
    expect(url.pathname).toBe('/hotpepper/middle_area/v1/');
    expect(url.searchParams.get('large_area')).toBe('Z011');
    expect(url.searchParams.get('format')).toBe('json');

    expect(res.status).toBe(200);
    const body = (await res.json()) as AreasResponse;
    expect(body.areas).toEqual([
      { code: 'Y055', name: '新宿' },
      { code: 'Y005', name: '銀座・有楽町・新橋・築地・月島' },
    ]);
  });

  test('中エリアを指定して小エリアの一覧を返す', async () => {
    fetchMock.mockResolvedValue(jsonResponse(smallAreaFixture));

    const res = await areas('level=small&middle_area=Y055');

    const url = upstreamUrl();
    expect(url.pathname).toBe('/hotpepper/small_area/v1/');
    expect(url.searchParams.get('middle_area')).toBe('Y055');
    expect(url.searchParams.get('format')).toBe('json');

    expect(res.status).toBe(200);
    const body = (await res.json()) as AreasResponse;
    expect(body.areas).toEqual([
      { code: 'X150', name: '東口・歌舞伎町方面' },
      { code: 'X151', name: '西口・都庁方面' },
    ]);
  });

  test.each([
    ['level がない', ''],
    ['level が不正', 'level=prefecture'],
    ['中エリアで大エリアの指定がない', 'level=middle'],
    ['小エリアで中エリアの指定がない', 'level=small'],
  ])('%s: 400 と bad_request を返し、ホットペッパーを呼ばない', async (_label, query) => {
    const res = await areas(query);

    expect(res.status).toBe(400);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('bad_request');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('ホットペッパーがエラーを返したとき 502 と upstream_error を返す', async () => {
    fetchMock.mockResolvedValue(jsonResponse(errorAuthFixture));

    const res = await areas('level=large');

    expect(res.status).toBe(502);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('upstream_error');
  });

  test('APIキーが設定されていないとき 500 と server_misconfigured を返す', async () => {
    delete process.env.HOTPEPPER_API_KEY;

    const res = await areas('level=large');

    expect(res.status).toBe(500);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('server_misconfigured');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/areas: APIキーをレスポンスに含めない', () => {
  test('成功時', async () => {
    fetchMock.mockResolvedValue(jsonResponse(largeAreaFixture));

    const res = await areas('level=large');

    expect(await responseText(res)).not.toContain(API_KEY);
  });

  test('エラー時', async () => {
    fetchMock.mockRejectedValue(
      new Error(`request to https://webservice.recruit.co.jp/hotpepper/large_area/v1/?key=${API_KEY} failed`),
    );

    const res = await areas('level=large');

    const text = await responseText(res);
    expect(text).not.toContain(API_KEY);
    expect(text).not.toContain('webservice.recruit.co.jp');
  });
});
