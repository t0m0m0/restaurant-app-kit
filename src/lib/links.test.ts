import { affiliateDisclosure, buildShopLink, type AppConfig } from './links';
import type { Shop } from './shop';

const shop: Shop = {
  id: 'J000000001',
  name: '居酒屋 テスト 新宿東口店',
  genre: {},
  url: 'https://www.hotpepper.jp/strJ000000001/',
};
const ENCODED_SHOP_URL = encodeURIComponent('https://www.hotpepper.jp/strJ000000001/');

function onConfig(affiliate: Partial<AppConfig['affiliate']> = {}): AppConfig {
  return {
    affiliate: {
      enabled: true,
      linkFormat: 'https://asp.example.com/click?id={affiliateId}&url={url}',
      affiliateId: 'abc123',
      disclosureText: '【PR】アフィリエイトリンクです',
      ...affiliate,
    },
  };
}

describe('buildShopLink(アフィリエイトオフ)', () => {
  test('店舗URLをそのまま返す', () => {
    const config: AppConfig = { affiliate: { enabled: false } };

    expect(buildShopLink(shop, config)).toBe('https://www.hotpepper.jp/strJ000000001/');
  });

  test('ASPの設定が入っていても、オフなら店舗URLをそのまま返す', () => {
    const config: AppConfig = {
      affiliate: {
        enabled: false,
        linkFormat: 'https://asp.example.com/click?id={affiliateId}&url={url}',
        affiliateId: 'abc123',
      },
    };

    expect(buildShopLink(shop, config)).toBe('https://www.hotpepper.jp/strJ000000001/');
  });

  test('店舗URLがない店では undefined を返す', () => {
    const config: AppConfig = { affiliate: { enabled: false } };
    const { url: _url, ...shopWithoutUrl } = shop;

    expect(buildShopLink(shopWithoutUrl, config)).toBeUndefined();
  });
});

describe('buildShopLink(アフィリエイトオン)', () => {
  test('config の形式の {affiliateId} と {url} を埋めたURLを返す。店舗URLはエンコードする', () => {
    expect(buildShopLink(shop, onConfig())).toBe(
      `https://asp.example.com/click?id=abc123&url=${ENCODED_SHOP_URL}`,
    );
  });

  test('形式が違えば、その形式どおりに作る', () => {
    const config = onConfig({
      linkFormat: 'https://track.example.net/r/{affiliateId}?to={url}&src=app',
      affiliateId: 'xyz-9',
    });

    expect(buildShopLink(shop, config)).toBe(
      `https://track.example.net/r/xyz-9?to=${ENCODED_SHOP_URL}&src=app`,
    );
  });

  test('ID もエンコードして埋める', () => {
    const config = onConfig({ affiliateId: 'a&b=c' });

    expect(buildShopLink(shop, config)).toBe(
      `https://asp.example.com/click?id=a%26b%3Dc&url=${ENCODED_SHOP_URL}`,
    );
  });

  test('同じ置き換え文字が複数あれば、すべて埋める', () => {
    const config = onConfig({
      linkFormat: 'https://asp.example.com/{affiliateId}/c?id={affiliateId}&url={url}&back={url}',
    });

    expect(buildShopLink(shop, config)).toBe(
      `https://asp.example.com/abc123/c?id=abc123&url=${ENCODED_SHOP_URL}&back=${ENCODED_SHOP_URL}`,
    );
  });

  test('店ごとに、その店のURLを埋める', () => {
    const other: Shop = { ...shop, id: 'J000000002', url: 'https://www.hotpepper.jp/strJ000000002/' };

    expect(buildShopLink(other, onConfig())).toBe(
      `https://asp.example.com/click?id=abc123&url=${encodeURIComponent('https://www.hotpepper.jp/strJ000000002/')}`,
    );
  });

  test('店舗URLがない店では undefined を返す', () => {
    const { url: _url, ...shopWithoutUrl } = shop;

    expect(buildShopLink(shopWithoutUrl, onConfig())).toBeUndefined();
  });

  describe('形式が使えないときは、店舗URLをそのまま返す', () => {
    test('linkFormat がない', () => {
      expect(buildShopLink(shop, onConfig({ linkFormat: undefined }))).toBe(shop.url);
    });

    test('linkFormat に {url} がない(店舗ページに着かない)', () => {
      const config = onConfig({ linkFormat: 'https://asp.example.com/click?id={affiliateId}' });

      expect(buildShopLink(shop, config)).toBe(shop.url);
    });

    test('{affiliateId} を使う形式なのに affiliateId がない', () => {
      expect(buildShopLink(shop, onConfig({ affiliateId: undefined }))).toBe(shop.url);
      expect(buildShopLink(shop, onConfig({ affiliateId: '' }))).toBe(shop.url);
    });

    test('作ったURLが https でない', () => {
      for (const linkFormat of [
        'http://asp.example.com/click?id={affiliateId}&url={url}',
        'javascript:alert(1)//{url}',
        '{url}',
        'not a url {url}',
      ]) {
        expect(buildShopLink(shop, onConfig({ linkFormat }))).toBe(shop.url);
      }
    });
  });

  describe('vos: 店舗URLの vos パラメータを、config の値にしてから埋める', () => {
    const VC_FORMAT =
      'https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=3791603&pid=892767113&vc_url={url}';

    test('バリューコマースの形式で、ASPの管理画面が出すリンクと同じURLを作る', () => {
      const vcShop: Shop = {
        ...shop,
        id: 'J004576962',
        url: 'https://www.hotpepper.jp/strJ004576962/?vos=nhppalsa000016',
      };
      const config = onConfig({ linkFormat: VC_FORMAT, affiliateId: undefined, vos: 'nhppvccp99002' });

      expect(buildShopLink(vcShop, config)).toBe(
        'https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=3791603&pid=892767113&vc_url=https%3A%2F%2Fwww.hotpepper.jp%2FstrJ004576962%2F%3Fvos%3Dnhppvccp99002',
      );
    });

    test('店舗URLに vos がなければ付ける', () => {
      expect(buildShopLink(shop, onConfig({ vos: 'nhppvccp99002' }))).toBe(
        `https://asp.example.com/click?id=abc123&url=${encodeURIComponent('https://www.hotpepper.jp/strJ000000001/?vos=nhppvccp99002')}`,
      );
    });

    test('店舗URLにすでに vos があれば置き換える。ほかのパラメータは残す', () => {
      const withParams: Shop = {
        ...shop,
        url: 'https://www.hotpepper.jp/strJ000000001/?vos=nhppalsa000016&foo=bar',
      };

      expect(buildShopLink(withParams, onConfig({ vos: 'nhppvccp99002' }))).toBe(
        `https://asp.example.com/click?id=abc123&url=${encodeURIComponent('https://www.hotpepper.jp/strJ000000001/?vos=nhppvccp99002&foo=bar')}`,
      );
    });

    test('vos がない、または空なら、店舗URLをそのまま埋める', () => {
      const withVos: Shop = { ...shop, url: 'https://www.hotpepper.jp/strJ000000001/?vos=nhppalsa000016' };
      const expected = `https://asp.example.com/click?id=abc123&url=${encodeURIComponent(withVos.url!)}`;

      expect(buildShopLink(withVos, onConfig({ vos: undefined }))).toBe(expected);
      expect(buildShopLink(withVos, onConfig({ vos: '' }))).toBe(expected);
    });

    test('vos があるときに店舗URLが読めなければ、アフィリエイトにせず店舗URLをそのまま返す', () => {
      const broken: Shop = { ...shop, url: 'not a url' };
      const config = onConfig({ vos: 'nhppvccp99002' });

      expect(buildShopLink(broken, config)).toBe('not a url');
      expect(affiliateDisclosure(broken, config)).toBeUndefined();
    });

    test('アフィリエイトがオフなら vos を変えない', () => {
      const withVos: Shop = { ...shop, url: 'https://www.hotpepper.jp/strJ000000001/?vos=nhppalsa000016' };
      const config: AppConfig = { affiliate: { enabled: false, vos: 'nhppvccp99002' } };

      expect(buildShopLink(withVos, config)).toBe(withVos.url);
    });
  });

  test('{affiliateId} を使わない形式なら、affiliateId がなくても作る', () => {
    const config = onConfig({
      linkFormat: 'https://asp.example.com/fixed-id/click?url={url}',
      affiliateId: undefined,
    });

    expect(buildShopLink(shop, config)).toBe(
      `https://asp.example.com/fixed-id/click?url=${ENCODED_SHOP_URL}`,
    );
  });
});

describe('affiliateDisclosure: 広告であることの表記', () => {
  test('オンでリンクを変換したときは、config の文言を返す', () => {
    expect(affiliateDisclosure(shop, onConfig())).toBe('【PR】アフィリエイトリンクです');
  });

  test('オフのときは出さない', () => {
    const config: AppConfig = {
      affiliate: { enabled: false, disclosureText: '【PR】アフィリエイトリンクです' },
    };

    expect(affiliateDisclosure(shop, config)).toBeUndefined();
  });

  test('オンでも、形式が使えず店舗URLのままなら出さない', () => {
    expect(affiliateDisclosure(shop, onConfig({ linkFormat: undefined }))).toBeUndefined();
  });

  test('店舗URLがない店(予約ボタンを出さない店)では出さない', () => {
    const { url: _url, ...shopWithoutUrl } = shop;

    expect(affiliateDisclosure(shopWithoutUrl, onConfig())).toBeUndefined();
  });

  test('オンで文言が空なら、決まった文言を出す(表記なしにしない)', () => {
    for (const disclosureText of [undefined, '', '   ']) {
      const text = affiliateDisclosure(shop, onConfig({ disclosureText }));
      expect(text).toEqual(expect.stringContaining('広告'));
    }
  });
});
