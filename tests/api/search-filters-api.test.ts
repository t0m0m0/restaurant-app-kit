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

const area = 'middle_area=Y055';
const CONDITION_PARAMS = ['genre', 'credit_card', 'special', 'keyword', 'party_capacity', 'private_room'];

describe('GET /api/search: 絞り込み条件(フェーズ7)', () => {
  test('何も指定しないときは、条件のパラメータを付けない', async () => {
    await search(area);

    const params = upstreamParams();
    for (const name of CONDITION_PARAMS) expect(params.has(name)).toBe(false);
  });

  test('ジャンル、クレジットカード、特集をカンマ区切りで渡す', async () => {
    await search(`${area}&genre=G001&genre=G002&credit_card=c01&special=SP00001,SP00002`);

    const params = upstreamParams();
    expect(params.get('genre')).toBe('G001,G002');
    expect(params.get('credit_card')).toBe('c01');
    expect(params.get('special')).toBe('SP00001,SP00002');
  });

  test('こだわりはオンのものだけ 1 で渡す', async () => {
    await search(`${area}&private_room=1&free_drink=1&wifi=0`);

    const params = upstreamParams();
    expect(params.get('private_room')).toBe('1');
    expect(params.get('free_drink')).toBe('1');
    expect(params.has('wifi')).toBe(false);
  });

  test('宴会の人数とキーワードをそのまま渡す', async () => {
    await search(`${area}&party_capacity=30&keyword=${encodeURIComponent('新宿 焼鳥')}`);

    const params = upstreamParams();
    expect(params.get('party_capacity')).toBe('30');
    expect(params.get('keyword')).toBe('新宿 焼鳥');
  });

  test('現在地検索にも条件を付けられる', async () => {
    await search('lat=35.6909&lng=139.7033&range=500&genre=G001');

    const params = upstreamParams();
    expect(params.get('lat')).toBe('35.6909');
    expect(params.get('genre')).toBe('G001');
  });

  test('予算や条件にないパラメータは、条件と一緒でも渡さない', async () => {
    // order はフェーズ10で並び順として受け取るので、ここでは送らない(tests/api/search-order-api.test.ts を参照)
    await search(`${area}&genre=G001&budget=B002&type=lite&name=abc`);

    const params = upstreamParams();
    for (const name of ['budget', 'order', 'type', 'name']) expect(params.has(name)).toBe(false);
  });

  test.each([
    ['形の違うコード', 'genre=G001;x'],
    ['多すぎるコード', `genre=${Array.from({ length: 11 }, (_, i) => `G${i}`).join(',')}`],
    ['0 と 1 以外のこだわり', 'private_room=yes'],
    ['整数でない宴会の人数', 'party_capacity=abc'],
    ['0 の宴会の人数', 'party_capacity=0'],
    ['長すぎるキーワード', `keyword=${'あ'.repeat(101)}`],
  ])('%s は bad_request で、ホットペッパーを呼ばない', async (_name, bad) => {
    const res = await search(`${area}&${bad}`);

    expect(res.status).toBe(400);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('bad_request');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
