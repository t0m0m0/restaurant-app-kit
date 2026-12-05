import { GET } from '../../app/api/config+api';
import type { AppConfig } from '../../src/lib/links';

const ENV_NAMES = [
  'AFFILIATE_ENABLED',
  'AFFILIATE_LINK_FORMAT',
  'AFFILIATE_ID',
  'AFFILIATE_DISCLOSURE_TEXT',
  'AFFILIATE_VOS',
  'HOTPEPPER_API_KEY',
] as const;

const FORMAT = 'https://asp.example.com/click?id={affiliateId}&url={url}';
const API_KEY = 'test-secret-key-0123456789';

const saved: Partial<Record<(typeof ENV_NAMES)[number], string>> = {};

beforeEach(() => {
  for (const name of ENV_NAMES) {
    saved[name] = process.env[name];
    delete process.env[name];
  }
  process.env.HOTPEPPER_API_KEY = API_KEY;
});

afterEach(() => {
  for (const name of ENV_NAMES) {
    if (saved[name] === undefined) delete process.env[name];
    else process.env[name] = saved[name];
  }
});

async function getConfig(): Promise<{ res: Response; body: AppConfig; text: string }> {
  const res = await GET(new Request('http://localhost:8081/api/config'));
  const text = await res.text();
  return { res, body: JSON.parse(text) as AppConfig, text };
}

function setOn() {
  process.env.AFFILIATE_ENABLED = 'true';
  process.env.AFFILIATE_LINK_FORMAT = FORMAT;
  process.env.AFFILIATE_ID = 'abc123';
  process.env.AFFILIATE_DISCLOSURE_TEXT = '【PR】アフィリエイトリンクです';
}

describe('GET /api/config: アフィリエイトの設定を環境変数から返す', () => {
  test('環境変数がなければオフ', async () => {
    const { res, body } = await getConfig();

    expect(res.status).toBe(200);
    expect(body).toEqual({ affiliate: { enabled: false } });
  });

  test('AFFILIATE_ENABLED=true なら、形式、ID、表記の文言を返す', async () => {
    setOn();

    const { body } = await getConfig();

    expect(body).toEqual({
      affiliate: {
        enabled: true,
        linkFormat: FORMAT,
        affiliateId: 'abc123',
        disclosureText: '【PR】アフィリエイトリンクです',
      },
    });
  });

  test('ID と文言がなければ、その項目を入れずに返す', async () => {
    process.env.AFFILIATE_ENABLED = 'true';
    process.env.AFFILIATE_LINK_FORMAT = FORMAT;

    const { body } = await getConfig();

    expect(body).toEqual({ affiliate: { enabled: true, linkFormat: FORMAT } });
  });

  test('AFFILIATE_VOS があれば vos として返す', async () => {
    setOn();
    process.env.AFFILIATE_VOS = 'nhppvccp99002';

    const { body } = await getConfig();

    expect(body.affiliate.vos).toBe('nhppvccp99002');
  });

  test('AFFILIATE_VOS がない、または空なら vos を入れない', async () => {
    for (const value of [undefined, '']) {
      setOn();
      if (value === undefined) delete process.env.AFFILIATE_VOS;
      else process.env.AFFILIATE_VOS = value;

      const { body } = await getConfig();

      expect(body.affiliate.enabled).toBe(true);
      expect('vos' in body.affiliate).toBe(false);
    }
  });

  test('オフのときは AFFILIATE_VOS があっても返さない', async () => {
    process.env.AFFILIATE_VOS = 'nhppvccp99002';

    const { body } = await getConfig();

    expect(body).toEqual({ affiliate: { enabled: false } });
  });

  test('AFFILIATE_ENABLED が true 以外ならオフ。形式と ID は返さない', async () => {
    for (const value of ['false', '1', 'yes', 'on', '', 'TRUE ']) {
      setOn();
      process.env.AFFILIATE_ENABLED = value;

      const { body } = await getConfig();

      expect(body).toEqual({ affiliate: { enabled: false } });
    }
  });

  test('オンでも形式がなければオフ', async () => {
    setOn();
    delete process.env.AFFILIATE_LINK_FORMAT;

    const { body } = await getConfig();

    expect(body).toEqual({ affiliate: { enabled: false } });
  });

  test('リクエストのたびに環境変数を読む(アプリを出し直さずに切り替えられる)', async () => {
    expect((await getConfig()).body.affiliate.enabled).toBe(false);

    setOn();
    expect((await getConfig()).body.affiliate.enabled).toBe(true);

    process.env.AFFILIATE_ENABLED = 'false';
    expect((await getConfig()).body.affiliate.enabled).toBe(false);
  });

  test('APIキーをレスポンスに含めない', async () => {
    setOn();

    const { res, text } = await getConfig();

    const headers = JSON.stringify([...res.headers.entries()]);
    expect(headers + text).not.toContain(API_KEY);
  });
});
