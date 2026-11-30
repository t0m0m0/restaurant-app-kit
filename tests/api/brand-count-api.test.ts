import type { ApiErrorBody, BrandCountResponse } from '../../src/lib/api-types';
import countFixture from '../../src/lib/hotpepper/__fixtures__/gourmet-search-count.json';
import emptyFixture from '../../src/lib/hotpepper/__fixtures__/gourmet-search-empty.json';
import errorParamFixture from '../../src/lib/hotpepper/__fixtures__/error-param.json';

type Route = typeof import('../../app/api/brand-count+api');

const API_KEY = 'test-secret-key-0123456789';
const HOUR = 60 * 60 * 1000;
const START = 1_700_000_000_000;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** results_available だけを変えたグルメサーチのレスポンス */
function countResponse(available: number): Response {
  return jsonResponse({ results: { ...countFixture.results, results_available: available } });
}

let GET: Route['GET'];
let fetchMock: jest.SpyInstance;
const originalKey = process.env.HOTPEPPER_API_KEY;

beforeEach(() => {
  // サーバー側のキャッシュはモジュールが持つので、テストごとに読み込み直して空にする
  jest.resetModules();
  ({ GET } = require('../../app/api/brand-count+api') as Route);
  jest.useFakeTimers({ now: START, doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  process.env.HOTPEPPER_API_KEY = API_KEY;
  fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => jsonResponse(countFixture));
});

afterEach(() => {
  fetchMock.mockRestore();
  jest.useRealTimers();
  if (originalKey === undefined) {
    delete process.env.HOTPEPPER_API_KEY;
  } else {
    process.env.HOTPEPPER_API_KEY = originalKey;
  }
});

function countBrands(brands: string[], extra = ''): Promise<Response> {
  const query = brands.map((b) => `brand=${encodeURIComponent(b)}`).join('&');
  return GET(new Request(`http://localhost:8081/api/brand-count?${query}${extra}`));
}

function upstreamUrls(): URL[] {
  return fetchMock.mock.calls.map(([input]) => new URL(input instanceof Request ? input.url : String(input)));
}

async function responseText(res: Response): Promise<string> {
  const headers = JSON.stringify([...res.headers.entries()]);
  return headers + (await res.text());
}

describe('GET /api/brand-count: 件数確認のクエリ', () => {
  test('グルメサーチAPIを format=json、APIキー付きで呼ぶ', async () => {
    await countBrands(['テスト酒場']);

    const [url] = upstreamUrls();
    expect(url.hostname).toBe('webservice.recruit.co.jp');
    expect(url.pathname).toBe('/hotpepper/gourmet/v1/');
    expect(url.searchParams.get('key')).toBe(API_KEY);
    expect(url.searchParams.get('format')).toBe('json');
  });

  test('ブランド名を keyword と name の両方に入れる', async () => {
    await countBrands(['テスト酒場']);

    const params = upstreamUrls()[0].searchParams;
    expect(params.getAll('keyword')).toEqual(['テスト酒場']);
    expect(params.getAll('name')).toEqual(['テスト酒場']);
  });

  test('空白を含むブランド名も、そのまま keyword と name に入れる', async () => {
    await countBrands(['個室居酒屋 和民']);

    const params = upstreamUrls()[0].searchParams;
    expect(params.get('keyword')).toBe('個室居酒屋 和民');
    expect(params.get('name')).toBe('個室居酒屋 和民');
  });

  test('件数だけが要るので、店舗は1件だけ取る(count=1)', async () => {
    await countBrands(['テスト酒場']);

    expect(upstreamUrls()[0].searchParams.get('count')).toBe('1');
  });

  test('エリアや現在地で絞らない。クライアントが送ってきても付けない', async () => {
    await countBrands(
      ['テスト酒場'],
      '&large_area=Z011&middle_area=Y055&small_area=X150&lat=35.69&lng=139.70&range=1000&service_area=SA11&large_service_area=SS10',
    );

    const params = upstreamUrls()[0].searchParams;
    for (const name of [
      'large_area',
      'middle_area',
      'small_area',
      'lat',
      'lng',
      'range',
      'service_area',
      'large_service_area',
    ]) {
      expect(params.has(name)).toBe(false);
    }
  });

  test('クライアントが key や keyword を送ってきても上書きされない', async () => {
    await countBrands(['テスト酒場'], '&key=attacker&keyword=other&name=other&count=100');

    const params = upstreamUrls()[0].searchParams;
    expect(params.get('key')).toBe(API_KEY);
    expect(params.getAll('keyword')).toEqual(['テスト酒場']);
    expect(params.getAll('name')).toEqual(['テスト酒場']);
    expect(params.get('count')).toBe('1');
  });

  test('ブランドごとに1回ずつ呼ぶ', async () => {
    await countBrands(['テスト酒場', 'まちの食堂', 'ビストロ 青山']);

    expect(upstreamUrls().map((u) => u.searchParams.get('name'))).toEqual(
      expect.arrayContaining(['テスト酒場', 'まちの食堂', 'ビストロ 青山']),
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  test('前後の空白を除き、同じブランド名が重なっていたら1回だけ呼ぶ', async () => {
    const res = await countBrands([' テスト酒場 ', 'テスト酒場']);
    const body = (await res.json()) as BrandCountResponse;

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(upstreamUrls()[0].searchParams.get('name')).toBe('テスト酒場');
    expect(body.counts).toEqual([{ brand: 'テスト酒場', count: 37 }]);
  });
});

describe('GET /api/brand-count: 成功時のレスポンス', () => {
  test('ブランドごとの総件数(results_available)を、リクエストの順で返す', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const name = new URL(input instanceof Request ? input.url : String(input)).searchParams.get('name');
      return name === 'テスト酒場' ? countResponse(37) : jsonResponse(emptyFixture);
    });

    const res = await countBrands(['まちの食堂', 'テスト酒場']);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual<BrandCountResponse>({
      counts: [
        { brand: 'まちの食堂', count: 0 },
        { brand: 'テスト酒場', count: 37 },
      ],
    });
  });

  test('件数を取れなかったブランドは counts に入れず、ほかのブランドは返す', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const name = new URL(input instanceof Request ? input.url : String(input)).searchParams.get('name');
      return name === 'テスト酒場' ? countResponse(37) : jsonResponse(errorParamFixture);
    });

    const res = await countBrands(['まちの食堂', 'テスト酒場']);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual<BrandCountResponse>({ counts: [{ brand: 'テスト酒場', count: 37 }] });
  });

  test('どのブランドの件数も取れなかったら 502 と upstream_error を返す', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({}, 500));

    const res = await countBrands(['まちの食堂', 'テスト酒場']);

    expect(res.status).toBe(502);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('upstream_error');
  });
});

describe('GET /api/brand-count: 1回のリクエストで10ブランドまで', () => {
  const brands = (n: number) => Array.from({ length: n }, (_, i) => `ブランド${i}`);

  test('10ブランドなら受け付ける', async () => {
    const res = await countBrands(brands(10));

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  test('11ブランド以上なら 400 を返し、ホットペッパーを呼ばない', async () => {
    const res = await countBrands(brands(11));

    expect(res.status).toBe(400);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('bad_request');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('重なりを除いて10ブランド以下なら受け付ける', async () => {
    const res = await countBrands([...brands(10), 'ブランド0']);

    expect(res.status).toBe(200);
  });
});

describe('GET /api/brand-count: 不正なクエリ', () => {
  test('brand がなければ 400 を返し、ホットペッパーを呼ばない', async () => {
    const res = await GET(new Request('http://localhost:8081/api/brand-count'));

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('空白だけの brand は 400', async () => {
    const res = await countBrands(['  ']);

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('長すぎるブランド名は 400', async () => {
    const res = await countBrands(['あ'.repeat(101)]);

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/brand-count: 24時間のキャッシュ', () => {
  test('24時間以内に同じブランドを確かめるときは、ホットペッパーを呼ばずにキャッシュを返す', async () => {
    await countBrands(['テスト酒場']);
    jest.setSystemTime(START + 24 * HOUR - 1);
    fetchMock.mockImplementation(async () => countResponse(99));

    const res = await countBrands(['テスト酒場']);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await res.json()).toEqual<BrandCountResponse>({ counts: [{ brand: 'テスト酒場', count: 37 }] });
  });

  test('24時間たつとキャッシュが切れ、ホットペッパーを呼び直す', async () => {
    await countBrands(['テスト酒場']);
    jest.setSystemTime(START + 24 * HOUR);
    fetchMock.mockImplementation(async () => countResponse(99));

    const res = await countBrands(['テスト酒場']);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await res.json()).toEqual<BrandCountResponse>({ counts: [{ brand: 'テスト酒場', count: 99 }] });
  });

  test('キャッシュはブランドごと。キャッシュにないブランドだけ呼ぶ', async () => {
    await countBrands(['テスト酒場']);
    fetchMock.mockClear();

    await countBrands(['テスト酒場', 'まちの食堂']);

    expect(upstreamUrls().map((u) => u.searchParams.get('name'))).toEqual(['まちの食堂']);
  });

  test('件数を取れなかったブランドはキャッシュしない', async () => {
    fetchMock.mockImplementation(async () => jsonResponse(errorParamFixture));
    await countBrands(['テスト酒場']);
    fetchMock.mockImplementation(async () => countResponse(37));

    const res = await countBrands(['テスト酒場']);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await res.json()).toEqual<BrandCountResponse>({ counts: [{ brand: 'テスト酒場', count: 37 }] });
  });
});

describe('GET /api/brand-count: APIキーをレスポンスに含めない', () => {
  test('成功時', async () => {
    const res = await countBrands(['テスト酒場']);

    expect(await responseText(res)).not.toContain(API_KEY);
  });

  test('ホットペッパーのエラー時', async () => {
    fetchMock.mockImplementation(async () => jsonResponse(errorParamFixture));

    const res = await countBrands(['テスト酒場']);

    expect(await responseText(res)).not.toContain(API_KEY);
  });

  test('通信エラーのメッセージにキー付きのURLが入っていても漏らさない', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      throw new TypeError(`fetch failed: ${String(input)}`);
    });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await countBrands(['テスト酒場']);

    expect(res.status).toBe(502);
    expect(await responseText(res)).not.toContain(API_KEY);
    spy.mockRestore();
  });

  test('APIキーが設定されていないとき 500 と server_misconfigured を返し、ホットペッパーを呼ばない', async () => {
    delete process.env.HOTPEPPER_API_KEY;

    const res = await countBrands(['テスト酒場']);

    expect(res.status).toBe(500);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('server_misconfigured');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
