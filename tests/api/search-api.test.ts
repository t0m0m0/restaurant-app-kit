import { GET } from '../../app/api/search+api';
import type { ApiErrorBody, SearchResponse } from '../../src/lib/api-types';
import searchFixture from '../../src/lib/hotpepper/__fixtures__/gourmet-search.json';
import errorAuthFixture from '../../src/lib/hotpepper/__fixtures__/error-auth.json';
import errorParamFixture from '../../src/lib/hotpepper/__fixtures__/error-param.json';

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

describe('GET /api/search: クエリパラメータへの変換', () => {
  test('グルメサーチAPIを count=100、format=json、APIキー付きで呼ぶ', async () => {
    await search('lat=35.6909&lng=139.7033&range=1000');

    const url = upstreamUrl();
    expect(url.hostname).toBe('webservice.recruit.co.jp');
    expect(url.pathname).toBe('/hotpepper/gourmet/v1/');
    expect(url.searchParams.get('key')).toBe(API_KEY);
    expect(url.searchParams.get('count')).toBe('100');
    expect(url.searchParams.get('format')).toBe('json');
  });

  test('現在地検索では lat、lng と、メートルから変換した range を渡す', async () => {
    const cases: [string, string][] = [
      ['300', '1'],
      ['500', '2'],
      ['1000', '3'],
      ['2000', '4'],
      ['3000', '5'],
    ];
    for (const [meters, code] of cases) {
      fetchMock.mockClear();
      fetchMock.mockResolvedValue(jsonResponse(searchFixture));
      await search(`lat=35.6909&lng=139.7033&range=${meters}`);

      const params = upstreamUrl().searchParams;
      expect(params.get('lat')).toBe('35.6909');
      expect(params.get('lng')).toBe('139.7033');
      expect(params.get('range')).toBe(code);
    }
  });

  test('現在地検索で range を省略すると 1km(range=3)になる', async () => {
    await search('lat=35.6909&lng=139.7033');

    expect(upstreamUrl().searchParams.get('range')).toBe('3');
  });

  test('現在地検索ではエリアのパラメータを付けない', async () => {
    await search('lat=35.6909&lng=139.7033&range=500');

    const params = upstreamUrl().searchParams;
    expect(params.has('large_area')).toBe(false);
    expect(params.has('middle_area')).toBe(false);
    expect(params.has('small_area')).toBe(false);
  });

  test('エリア検索では large_area、middle_area、small_area をそのまま渡し、位置のパラメータを付けない', async () => {
    await search('large_area=Z011&middle_area=Y055&small_area=X150');

    const params = upstreamUrl().searchParams;
    expect(params.get('large_area')).toBe('Z011');
    expect(params.get('middle_area')).toBe('Y055');
    expect(params.get('small_area')).toBe('X150');
    expect(params.has('lat')).toBe(false);
    expect(params.has('lng')).toBe(false);
    expect(params.has('range')).toBe(false);
  });

  test('小エリアを選ばないエリア検索では small_area を付けない', async () => {
    await search('large_area=Z011&middle_area=Y055');

    const params = upstreamUrl().searchParams;
    expect(params.get('middle_area')).toBe('Y055');
    expect(params.has('small_area')).toBe(false);
  });

  test('start を省略すると 1 から取得する', async () => {
    await search('middle_area=Y055');

    expect(upstreamUrl().searchParams.get('start')).toBe('1');
  });

  test('start を指定するとその位置から取得する(ページング)', async () => {
    await search('middle_area=Y055&start=101');

    expect(upstreamUrl().searchParams.get('start')).toBe('101');
  });

  test('予算ではAPIを絞らない(budget を付けない)', async () => {
    await search('middle_area=Y055&budget=B002&budget_max=3000');

    const params = upstreamUrl().searchParams;
    expect(params.has('budget')).toBe(false);
    expect(params.has('budget_max')).toBe(false);
  });

  test('クライアントが key を送ってきても上書きされず、サーバーのキーを使う', async () => {
    await search('middle_area=Y055&key=attacker-key');

    expect(upstreamUrl().searchParams.getAll('key')).toEqual([API_KEY]);
  });
});

describe('GET /api/search: 成功時のレスポンス', () => {
  test('店舗を Shop 型にして、件数の情報と一緒に返す', async () => {
    const res = await search('middle_area=Y055');

    expect(res.status).toBe(200);
    const body = (await res.json()) as SearchResponse;
    expect(body.resultsAvailable).toBe(247);
    expect(body.resultsReturned).toBe(3);
    expect(body.resultsStart).toBe(1);
    expect(body.shops.map((s) => s.id)).toEqual(['J000000001', 'J000000002', 'J000000003']);
    expect(body.shops[0].name).toBe('居酒屋 テスト 新宿東口店');
    expect(body.shops[0].url).toBe('https://www.hotpepper.jp/strJ000000001/');
  });
});

describe('GET /api/search: 不正なクエリ', () => {
  test.each([
    ['場所の指定がない', ''],
    ['緯度だけ', 'lat=35.6909'],
    ['緯度が数値でない', 'lat=abc&lng=139.7033'],
    ['範囲が選択肢にない', 'lat=35.6909&lng=139.7033&range=700'],
    ['start が1未満', 'middle_area=Y055&start=0'],
    ['start が数値でない', 'middle_area=Y055&start=x'],
  ])('%s: 400 と bad_request を返し、ホットペッパーを呼ばない', async (_label, query) => {
    const res = await search(query);

    expect(res.status).toBe(400);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('bad_request');
    expect(typeof body.error.message).toBe('string');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/search: ホットペッパーのエラー', () => {
  test.each([
    ['認証エラー(error が配列)', errorAuthFixture],
    ['パラメータ不正(error がオブジェクト)', errorParamFixture],
  ])('%s: 502 と upstream_error を返す', async (_label, fixture) => {
    // ホットペッパーはエラーでも HTTP 200 を返す
    fetchMock.mockResolvedValue(jsonResponse(fixture, 200));

    const res = await search('middle_area=Y055');

    expect(res.status).toBe(502);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error.code).toBe('upstream_error');
    expect(typeof body.error.message).toBe('string');
  });

  test('HTTP エラーのとき 502 と upstream_error を返す', async () => {
    fetchMock.mockResolvedValue(new Response('Service Unavailable', { status: 503 }));

    const res = await search('middle_area=Y055');

    expect(res.status).toBe(502);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('upstream_error');
  });

  test('JSON でない応答のとき 502 と upstream_error を返す', async () => {
    fetchMock.mockResolvedValue(new Response('<html>maintenance</html>', { status: 200 }));

    const res = await search('middle_area=Y055');

    expect(res.status).toBe(502);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('upstream_error');
  });

  test('通信に失敗したとき 502 と upstream_error を返す', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    const res = await search('middle_area=Y055');

    expect(res.status).toBe(502);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('upstream_error');
  });

  test('APIキーが設定されていないとき 500 と server_misconfigured を返し、ホットペッパーを呼ばない', async () => {
    delete process.env.HOTPEPPER_API_KEY;

    const res = await search('middle_area=Y055');

    expect(res.status).toBe(500);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('server_misconfigured');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/search: APIキーをレスポンスに含めない', () => {
  test('成功時', async () => {
    const res = await search('lat=35.6909&lng=139.7033');

    expect(await responseText(res)).not.toContain(API_KEY);
  });

  test('ホットペッパーのエラー時', async () => {
    fetchMock.mockResolvedValue(jsonResponse(errorAuthFixture));

    const res = await search('middle_area=Y055');

    expect(await responseText(res)).not.toContain(API_KEY);
  });

  test('通信エラーのメッセージにキー付きのURLが入っていても漏らさない', async () => {
    fetchMock.mockRejectedValue(
      new Error(
        `request to https://webservice.recruit.co.jp/hotpepper/gourmet/v1/?key=${API_KEY} failed`,
      ),
    );

    const res = await search('middle_area=Y055');

    const text = await responseText(res);
    expect(text).not.toContain(API_KEY);
    expect(text).not.toContain('webservice.recruit.co.jp');
  });
});
