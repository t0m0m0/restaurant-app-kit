import { AFFILIATE_OFF_CONFIG, fetchAppConfig, parseAppConfig } from './app-config';
import type { AppConfig } from './links';

const ON: AppConfig = {
  affiliate: {
    enabled: true,
    linkFormat: 'https://asp.example.com/click?id={affiliateId}&url={url}',
    affiliateId: 'abc123',
    disclosureText: '【PR】アフィリエイトリンクです',
  },
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('AFFILIATE_OFF_CONFIG', () => {
  test('アフィリエイトはオフ', () => {
    expect(AFFILIATE_OFF_CONFIG.affiliate.enabled).toBe(false);
  });
});

describe('parseAppConfig', () => {
  test('正しい形の config はそのまま使う', () => {
    expect(parseAppConfig(ON)).toEqual(ON);
  });

  test('オフの config はオフ', () => {
    expect(parseAppConfig({ affiliate: { enabled: false } }).affiliate.enabled).toBe(false);
  });

  test('形がおかしければオフとして扱う', () => {
    for (const value of [
      undefined,
      null,
      'enabled',
      42,
      [],
      {},
      { affiliate: null },
      { affiliate: 'on' },
      { affiliate: { enabled: 'true', linkFormat: ON.affiliate.linkFormat } },
      { affiliate: { enabled: 1, linkFormat: ON.affiliate.linkFormat } },
    ]) {
      expect(parseAppConfig(value)).toEqual(AFFILIATE_OFF_CONFIG);
    }
  });

  test('オンでも linkFormat が文字列でなければオフとして扱う', () => {
    for (const linkFormat of [undefined, null, 1, '']) {
      const value = { affiliate: { ...ON.affiliate, linkFormat } };
      expect(parseAppConfig(value).affiliate.enabled).toBe(false);
    }
  });

  test('文字列でない affiliateId と disclosureText は捨てる', () => {
    const value = { affiliate: { ...ON.affiliate, affiliateId: 123, disclosureText: { text: 'x' } } };

    const config = parseAppConfig(value);
    expect(config.affiliate.enabled).toBe(true);
    expect(config.affiliate.affiliateId).toBeUndefined();
    expect(config.affiliate.disclosureText).toBeUndefined();
  });

  test('vos が文字列なら使う', () => {
    const value = { affiliate: { ...ON.affiliate, vos: 'nhppvccp99002' } };

    expect(parseAppConfig(value).affiliate.vos).toBe('nhppvccp99002');
  });

  test('文字列でない vos は捨てる', () => {
    for (const vos of [123, null, { v: 'x' }, ['nhppvccp99002']]) {
      const config = parseAppConfig({ affiliate: { ...ON.affiliate, vos } });
      expect(config.affiliate.enabled).toBe(true);
      expect(config.affiliate.vos).toBeUndefined();
    }
  });
});

describe('fetchAppConfig: 取得に失敗したらアフィリエイトオフとして扱う', () => {
  test('取得できれば、その config を返す', async () => {
    const fetchFn = jest.fn(async () => jsonResponse(ON));

    await expect(fetchAppConfig(fetchFn)).resolves.toEqual(ON);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(String((fetchFn.mock.calls[0] as unknown[])[0])).toContain('/api/config');
  });

  test('通信に失敗したらオフ(例外を投げない)', async () => {
    const fetchFn = jest.fn(async (): Promise<Response> => {
      throw new TypeError('Network request failed');
    });

    await expect(fetchAppConfig(fetchFn)).resolves.toEqual(AFFILIATE_OFF_CONFIG);
  });

  test('サーバーがエラーを返したらオフ。本文にオンの config があっても使わない', async () => {
    for (const status of [400, 404, 500, 502]) {
      const fetchFn = jest.fn(async () => jsonResponse(ON, status));
      await expect(fetchAppConfig(fetchFn)).resolves.toEqual(AFFILIATE_OFF_CONFIG);
    }
  });

  test('本文が JSON でなければオフ', async () => {
    const fetchFn = jest.fn(async () => new Response('<html>error</html>', { status: 200 }));

    await expect(fetchAppConfig(fetchFn)).resolves.toEqual(AFFILIATE_OFF_CONFIG);
  });

  test('本文の形がおかしければオフ', async () => {
    const fetchFn = jest.fn(async () => jsonResponse({ affiliate: { enabled: 'yes' } }));

    await expect(fetchAppConfig(fetchFn)).resolves.toEqual(AFFILIATE_OFF_CONFIG);
  });
});
