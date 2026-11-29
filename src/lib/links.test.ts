import { buildShopLink, type AppConfig } from './links';
import type { Shop } from './shop';

const shop: Shop = {
  id: 'J000000001',
  name: '居酒屋 テスト 新宿東口店',
  genre: {},
  url: 'https://www.hotpepper.jp/strJ000000001/',
};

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
