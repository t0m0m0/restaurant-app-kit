import { RESERVE_TAP_EVENT, sendReserveTap } from './analytics';

// 店舗データと位置情報に当たる語。送る内容にどれも入っていないことを確かめる
const FORBIDDEN = [
  'shop',
  'J000000001',
  'hotpepper',
  'name',
  'url',
  'lat',
  'lng',
  'range',
  'area',
  'location',
  'coords',
  '35.69',
  '139.70',
];

function captured(fetchFn: jest.Mock): { url: string; init: RequestInit; text: string } {
  expect(fetchFn).toHaveBeenCalledTimes(1);
  const [input, init = {}] = fetchFn.mock.calls[0] as [unknown, RequestInit | undefined];
  const url = String(input);
  const text = [url, JSON.stringify(init.headers ?? {}), String(init.body ?? '')].join('\n');
  return { url, init, text };
}

describe('sendReserveTap: 予約ボタンのタップ計測', () => {
  test('/api/events に POST で送る', async () => {
    const fetchFn = jest.fn(async () => new Response(null, { status: 204 }));

    await sendReserveTap(fetchFn);

    const { url, init } = captured(fetchFn);
    expect(url).toMatch(/\/api\/events$/);
    expect(init.method).toBe('POST');
  });

  test('本文はイベント名だけ', async () => {
    const fetchFn = jest.fn(async () => new Response(null, { status: 204 }));

    await sendReserveTap(fetchFn);

    const { init } = captured(fetchFn);
    expect(JSON.parse(String(init.body))).toEqual({ event: RESERVE_TAP_EVENT });
  });

  test('URL、ヘッダー、本文のどこにも店舗データと位置情報が入らない', async () => {
    const fetchFn = jest.fn(async () => new Response(null, { status: 204 }));

    await sendReserveTap(fetchFn);

    const { url, text } = captured(fetchFn);
    expect(new URL(url, 'http://localhost').search).toBe('');
    for (const word of FORBIDDEN) {
      expect(text.toLowerCase()).not.toContain(word.toLowerCase());
    }
  });

  test('送れなくても例外を投げない(予約ボタンの動きを止めない)', async () => {
    const failing = jest.fn(async (): Promise<Response> => {
      throw new TypeError('Network request failed');
    });
    const serverError = jest.fn(async () => new Response('error', { status: 500 }));

    await expect(sendReserveTap(failing)).resolves.toBeUndefined();
    await expect(sendReserveTap(serverError)).resolves.toBeUndefined();
  });
});
