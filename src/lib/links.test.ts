import { buildShopLink, type AffiliateConfig } from './links';
import type { Shop } from './types';

function makeShop(url: string): Shop {
  return {
    id: 'J001234567',
    name: 'テスト食堂',
    nameKana: '',
    address: '',
    stationName: '',
    lat: null,
    lng: null,
    genre: { code: '', name: '', catch: '' },
    subGenre: null,
    budget: { code: null, name: '', average: '' },
    budgetMemo: '',
    catch: '',
    access: '',
    open: '',
    close: '',
    capacity: null,
    url,
    photo: { l: null, m: null, s: null },
    logoImage: null,
    largeArea: null,
    middleArea: null,
    smallArea: null,
  };
}

describe('buildShopLink(アフィリエイトオフ)', () => {
  const off: AffiliateConfig = { enabled: false, linkFormat: null, affiliateId: null, disclosure: null };

  test('APIが返した店舗URLをそのまま返す', () => {
    const url = 'https://www.hotpepper.jp/strJ001234567/?vos=nhppalsa000016';
    expect(buildShopLink(makeShop(url), off)).toBe(url);
  });

  test('オフなら、リンク形式やIDが設定されていても店舗URLをそのまま返す', () => {
    const url = 'https://www.hotpepper.jp/strJ001234567/?vos=nhppalsa000016';
    const config: AffiliateConfig = {
      enabled: false,
      linkFormat: 'https://asp.example.com/click?id={id}&url={url}',
      affiliateId: 'aff-123',
      disclosure: '広告',
    };
    expect(buildShopLink(makeShop(url), config)).toBe(url);
  });
});
