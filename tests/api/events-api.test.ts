import { POST } from '../../app/api/events+api';

let logSpy: jest.SpyInstance;
let infoSpy: jest.SpyInstance;
let warnSpy: jest.SpyInstance;
let errorSpy: jest.SpyInstance;

beforeEach(() => {
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

function post(body: string, query = ''): Promise<Response> {
  return POST(
    new Request(`http://localhost:8081/api/events${query}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    }),
  );
}

/** サーバーが記録した内容(console に出したものすべて) */
function recorded(): string {
  return [logSpy, infoSpy, warnSpy, errorSpy]
    .flatMap((spy) => spy.mock.calls)
    .map((args: unknown[]) => args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '))
    .join('\n');
}

/** 記録したイベント。1行に1つの JSON */
function recordedEvents(): unknown[] {
  return logSpy.mock.calls.map(([line]: [string]) => JSON.parse(line));
}

describe('POST /api/events: 予約ボタンのタップ数を記録する', () => {
  test('reserve_tap を受け取ったら1件記録し、204 を返す', async () => {
    const res = await post(JSON.stringify({ event: 'reserve_tap' }));

    expect(res.status).toBe(204);
    expect(recordedEvents()).toEqual([{ type: 'app_event', event: 'reserve_tap' }]);
  });

  test('店舗データや位置情報が送られてきても、記録しない', async () => {
    const body = JSON.stringify({
      event: 'reserve_tap',
      shopId: 'J000000001',
      name: '居酒屋 テスト 新宿東口店',
      url: 'https://www.hotpepper.jp/strJ000000001/',
      lat: 35.6909,
      lng: 139.7033,
    });

    const res = await post(body, '?lat=35.6909&lng=139.7033&shop=J000000001');

    expect(res.status).toBe(204);
    expect(recordedEvents()).toEqual([{ type: 'app_event', event: 'reserve_tap' }]);
    const text = recorded();
    for (const value of ['J000000001', '居酒屋', 'hotpepper.jp', '35.69', '139.70']) {
      expect(text).not.toContain(value);
    }
  });

  test('知らないイベントは 400 を返し、記録しない', async () => {
    for (const body of [
      JSON.stringify({ event: 'shop_view' }),
      JSON.stringify({ event: '' }),
      JSON.stringify({}),
      JSON.stringify({ event: ['reserve_tap'] }),
      JSON.stringify('reserve_tap'),
      'null',
    ]) {
      const res = await post(body);
      expect(res.status).toBe(400);
    }
    expect(recordedEvents()).toEqual([]);
  });

  test('本文が JSON でなければ 400 を返し、記録しない', async () => {
    const res = await post('event=reserve_tap&lat=35.6909');

    expect(res.status).toBe(400);
    expect(recordedEvents()).toEqual([]);
    expect(recorded()).not.toContain('35.69');
  });
});
