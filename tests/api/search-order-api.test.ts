import { GET } from '../../app/api/search+api';
import type { ApiErrorBody } from '../../src/lib/api-types';
import searchFixture from '../../src/lib/hotpepper/__fixtures__/gourmet-search.json';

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
  fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(searchFixture));
});

afterEach(() => {
  fetchMock.mockRestore();
  if (originalKey === undefined) {
    delete process.env.HOTPEPPER_API_KEY;
  } else {
    process.env.HOTPEPPER_API_KEY = originalKey;
  }
});

function search(query: string): Promise<Response> {
  return GET(new Request(`http://localhost:8081/api/search?${query}`));
}

function upstreamParams(): URLSearchParams {
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const input = fetchMock.mock.calls[0][0];
  return new URL(input instanceof Request ? input.url : String(input)).searchParams;
}

const here = 'lat=35.6909&lng=139.7033&range=1000';

describe('GET /api/search: 並び順(フェーズ10)', () => {
  test('現在地検索の order=recommend は、おすすめ順(order=4)で渡す', async () => {
    const res = await search(`${here}&order=recommend`);

    expect(res.status).toBe(200);
    expect(upstreamParams().get('order')).toBe('4');
  });

  test('現在地検索の order=distance は、order を付けない(APIが距離順にする)', async () => {
    const res = await search(`${here}&order=distance`);

    expect(res.status).toBe(200);
    expect(upstreamParams().has('order')).toBe(false);
  });

  test('order を指定しないときは、order を付けない', async () => {
    const res = await search(here);

    expect(res.status).toBe(200);
    expect(upstreamParams().has('order')).toBe(false);
  });

  test('order=recommend と絞り込み条件を一緒に渡せる', async () => {
    await search(`${here}&order=recommend&genre=G001`);

    const params = upstreamParams();
    expect(params.get('order')).toBe('4');
    expect(params.get('genre')).toBe('G001');
  });

  test.each([
    ['エリア検索で order=distance', 'middle_area=Y055&order=distance'],
    ['エリア検索で order=recommend', 'middle_area=Y055&order=recommend'],
    ['APIの値をそのまま渡そうとする(order=4)', `${here}&order=4`],
    ['店名かな順(order=1)', `${here}&order=1`],
    ['知らない値', `${here}&order=price`],
    ['空の値', `${here}&order=`],
  ])('%s: 400 と bad_request を返し、ホットペッパーを呼ばない', async (_label, query) => {
    const res = await search(query);

    expect(res.status).toBe(400);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('bad_request');
    expect(typeof body.error.message).toBe('string');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
