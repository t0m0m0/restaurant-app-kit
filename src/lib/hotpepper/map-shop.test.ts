import searchFixture from './__fixtures__/gourmet-search.json';
import { toShop, toShops } from './map-shop';

const [fullShop, partialShop, minimalShop] = searchFixture.results.shop;

describe('toShop', () => {
  test('すべての項目がそろった店を Shop 型に変換する', () => {
    expect(toShop(fullShop)).toEqual({
      id: 'J000000001',
      name: '居酒屋 テスト 新宿東口店',
      nameKana: 'いざかや てすと しんじゅくひがしぐちてん',
      catch: '駅から徒歩3分 個室あり',
      genre: { code: 'G001', name: '居酒屋', catch: '炭火焼き鳥と日本酒' },
      subGenre: { code: 'G012', name: '焼き鳥' },
      budget: { code: 'B002', name: '2001～3000円', average: '2500円' },
      address: '東京都新宿区新宿3-1-1',
      stationName: '新宿',
      access: 'JR新宿駅東口より徒歩3分',
      lat: 35.6909,
      lng: 139.7033,
      open: '月～金: 17:00～翌0:00',
      close: '日',
      url: 'https://www.hotpepper.jp/strJ000000001/',
      photo: {
        large: 'https://imgfp.hotp.jp/IMGH/00/00/P000000001/P000000001_238.jpg',
        medium: 'https://imgfp.hotp.jp/IMGH/00/00/P000000001/P000000001_168.jpg',
        small: 'https://imgfp.hotp.jp/IMGH/00/00/P000000001/P000000001_58_s.jpg',
      },
      logoImage: 'https://imgfp.hotp.jp/IMGH/00/00/P000000001/P000000001_69.jpg',
      largeArea: { code: 'Z011', name: '東京' },
      middleArea: { code: 'Y055', name: '新宿' },
      smallArea: { code: 'X150', name: '東口・歌舞伎町方面' },
    });
  });

  test('店名や説明文を書き換えない(APIの値をそのまま使う)', () => {
    const raw = {
      id: 'J000000009',
      name: '  ｶﾌｪ　ＡＢＣ  ',
      catch: '★毎日営業★',
      genre: { name: 'カフェ', catch: '自家焙煎' },
    };

    const shop = toShop(raw);

    expect(shop?.name).toBe('  ｶﾌｪ　ＡＢＣ  ');
    expect(shop?.catch).toBe('★毎日営業★');
    expect(shop?.genre.catch).toBe('自家焙煎');
  });

  test('一部の項目が欠けていても落ちず、欠けた項目は undefined になる', () => {
    const shop = toShop(partialShop);

    expect(shop).not.toBeNull();
    expect(shop?.id).toBe('J000000002');
    expect(shop?.name).toBe('カフェ サンプル');
    expect(shop?.catch).toBeUndefined();
    expect(shop?.genre).toEqual({ code: 'G014', name: 'カフェ・スイーツ', catch: undefined });
    expect(shop?.photo?.large).toBe('https://imgfp.hotp.jp/IMGH/00/00/P000000002/P000000002_238.jpg');
    expect(shop?.photo?.medium).toBeUndefined();
    expect(shop?.open).toBeUndefined();
  });

  test('緯度経度が文字列で返ってきても数値にする', () => {
    const shop = toShop(partialShop);

    expect(shop?.lat).toBe(35.6895);
    expect(shop?.lng).toBe(139.7005);
  });

  test('予算コードが空の店は budget を undefined にする', () => {
    expect(toShop(partialShop)?.budget).toBeUndefined();
  });

  test('id と name だけの店でも落ちない', () => {
    const shop = toShop(minimalShop);

    expect(shop).toEqual(
      expect.objectContaining({
        id: 'J000000003',
        name: 'ダイニング 最小',
        genre: {},
      }),
    );
    expect(shop?.budget).toBeUndefined();
    expect(shop?.url).toBeUndefined();
    expect(shop?.photo).toBeUndefined();
    expect(shop?.lat).toBeUndefined();
  });

  test('ネストした項目の型が想定と違っても落ちない', () => {
    const raw = {
      id: 'J000000010',
      name: '型違い',
      genre: 'ラーメン',
      budget: null,
      urls: [],
      photo: { pc: null },
      lat: 'not-a-number',
    };

    const shop = toShop(raw);

    expect(shop?.id).toBe('J000000010');
    expect(shop?.genre).toEqual({});
    expect(shop?.budget).toBeUndefined();
    expect(shop?.url).toBeUndefined();
    expect(shop?.photo).toBeUndefined();
    expect(shop?.lat).toBeUndefined();
  });

  test.each([
    ['null', null],
    ['文字列', 'J000000001'],
    ['id がない', { name: '名無し' }],
    ['id が空', { id: '', name: '空ID' }],
  ])('%s のときは null を返す', (_label, raw) => {
    expect(toShop(raw)).toBeNull();
  });

  test('name がないときは空文字にする', () => {
    expect(toShop({ id: 'J000000011' })?.name).toBe('');
  });
});

describe('toShops', () => {
  test('results.shop の全件を変換する', () => {
    const shops = toShops(searchFixture.results.shop);

    expect(shops.map((s) => s.id)).toEqual(['J000000001', 'J000000002', 'J000000003']);
  });

  test('変換できない要素だけを捨てる', () => {
    const shops = toShops([fullShop, null, { name: 'idなし' }, minimalShop]);

    expect(shops.map((s) => s.id)).toEqual(['J000000001', 'J000000003']);
  });

  test.each([
    ['undefined', undefined],
    ['null', null],
    ['オブジェクト', { id: 'J000000001' }],
  ])('配列でない(%s)ときは空配列を返す', (_label, raw) => {
    expect(toShops(raw)).toEqual([]);
  });
});
