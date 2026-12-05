import { GET } from '../../app/api/masters+api';
import type { ApiErrorBody, MastersResponse } from '../../src/lib/api-types';
import creditCardFixture from '../../src/lib/hotpepper/__fixtures__/credit-card.json';
import errorAuthFixture from '../../src/lib/hotpepper/__fixtures__/error-auth.json';
import genreFixture from '../../src/lib/hotpepper/__fixtures__/genre.json';
import specialFixture from '../../src/lib/hotpepper/__fixtures__/special.json';

const API_KEY = 'test-secret-key-0123456789';

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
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

function masters(query: string): Promise<Response> {
  return GET(new Request(`http://localhost:8081/api/masters?${query}`));
}

function upstreamUrl(): URL {
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const input = fetchMock.mock.calls[0][0];
  return new URL(input instanceof Request ? input.url : String(input));
}

describe('GET /api/masters', () => {
  test('kind=genre はジャンルマスタを呼び、コードと名前の一覧を返す', async () => {
    fetchMock.mockResolvedValue(jsonResponse(genreFixture));

    const res = await masters('kind=genre');

    const url = upstreamUrl();
    expect(url.pathname).toBe('/hotpepper/genre/v1/');
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.get('key')).toBe(API_KEY);
    expect(res.status).toBe(200);
    const body = (await res.json()) as MastersResponse;
    expect(body.items).toEqual([
      { code: 'G001', name: '居酒屋' },
      { code: 'G002', name: 'ダイニングバー・バル' },
      { code: 'G004', name: '和食' },
    ]);
  });

  test('kind=credit_card はクレジットカードマスタを呼ぶ', async () => {
    fetchMock.mockResolvedValue(jsonResponse(creditCardFixture));

    const res = await masters('kind=credit_card');

    expect(upstreamUrl().pathname).toBe('/hotpepper/credit_card/v1/');
    expect(((await res.json()) as MastersResponse).items).toEqual([
      { code: 'c01', name: 'VISA' },
      { code: 'c02', name: 'MasterCard' },
    ]);
  });

  test('kind=special は特集マスタを呼び、コードと名前だけを返す', async () => {
    fetchMock.mockResolvedValue(jsonResponse(specialFixture));

    const res = await masters('kind=special');

    expect(upstreamUrl().pathname).toBe('/hotpepper/special/v1/');
    expect(((await res.json()) as MastersResponse).items).toEqual([
      { code: 'SP00001', name: '記念日におすすめ' },
      { code: 'SP00002', name: '飲み放題が安い' },
    ]);
  });

  test('kind がない、または知らない値のときは bad_request で、ホットペッパーを呼ばない', async () => {
    for (const query of ['', 'kind=area', 'kind=__proto__']) {
      const res = await masters(query);
      expect(res.status).toBe(400);
      expect(((await res.json()) as ApiErrorBody).error.code).toBe('bad_request');
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('ホットペッパーがエラーを返したときは upstream_error', async () => {
    fetchMock.mockResolvedValue(jsonResponse(errorAuthFixture));

    const res = await masters('kind=genre');

    expect(res.status).toBe(502);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('upstream_error');
  });

  test('APIキーがレスポンスに含まれない', async () => {
    fetchMock.mockResolvedValue(jsonResponse(genreFixture));

    const res = await masters('kind=genre');

    const text = JSON.stringify([...res.headers.entries()]) + (await res.text());
    expect(text).not.toContain(API_KEY);
  });
});
