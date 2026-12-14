import { GET } from '../../app/api/search+api';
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

// フェーズ11で並び順の選択をなくした。order は「渡さない条件」に戻り、受け取っても使わない
describe('GET /api/search: 並び順を受け付けない(フェーズ11)', () => {
  test('order を指定しないときは、order を付けない', async () => {
    const res = await search(here);

    expect(res.status).toBe(200);
    expect(upstreamParams().has('order')).toBe(false);
  });

  test.each([
    ['おすすめ順(order=recommend)', `${here}&order=recommend`],
    ['近い順(order=distance)', `${here}&order=distance`],
    ['APIの値をそのまま渡そうとする(order=4)', `${here}&order=4`],
    ['店名かな順(order=1)', `${here}&order=1`],
    ['知らない値', `${here}&order=price`],
    ['空の値', `${here}&order=`],
  ])('現在地検索で %s: 200 を返し、order を付けない', async (_label, query) => {
    const res = await search(query);

    expect(res.status).toBe(200);
    const params = upstreamParams();
    expect(params.has('order')).toBe(false);
    expect(params.get('lat')).toBe('35.6909');
  });

  test.each([
    ['order=recommend', 'middle_area=Y055&order=recommend'],
    ['order=distance', 'middle_area=Y055&order=distance'],
  ])('エリア検索で %s: 200 を返し、order を付けない', async (_label, query) => {
    const res = await search(query);

    expect(res.status).toBe(200);
    const params = upstreamParams();
    expect(params.has('order')).toBe(false);
    expect(params.get('middle_area')).toBe('Y055');
  });

  test('order と絞り込み条件を一緒に受け取っても、絞り込み条件だけを渡す', async () => {
    await search(`${here}&order=recommend&genre=G001`);

    const params = upstreamParams();
    expect(params.has('order')).toBe(false);
    expect(params.get('genre')).toBe('G001');
  });
});
