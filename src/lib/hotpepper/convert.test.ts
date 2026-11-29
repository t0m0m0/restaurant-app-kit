import { toShop } from './convert';
import searchFixture from './__fixtures__/gourmet-search.json';

const [fullShop, sparseShop, shopWithoutId] = searchFixture.results.shop;

describe('toShop', () => {
  test('すべての項目がそろった店を Shop に変換する', () => {
    expect(toShop(fullShop)).toEqual({
      id: 'J001234567',
      name: '炭火焼鳥 とり源 新宿東口店',
      nameKana: 'すみびやきとり とりげん しんじゅくひがしぐちてん',
      address: '東京都新宿区新宿3-1-1',
      stationName: '新宿',
      lat: 35.6912345678,
      lng: 139.7034567891,
      genre: { code: 'G001', name: '居酒屋', catch: '炭火で焼く備長炭の焼鳥' },
      subGenre: { code: 'G002', name: 'ダイニングバー・バル' },
      budget: { code: 'B002', name: '2001～3000円', average: '2500円' },
      budgetMemo: 'お通し代300円',
      catch: '駅から徒歩2分 個室あり',
      access: 'JR新宿駅東口より徒歩2分',
      open: '月～金: 17:00～翌0:00',
      close: '日',
      capacity: 40,
      url: 'https://www.hotpepper.jp/strJ001234567/?vos=nhppalsa000016',
      photo: {
        l: 'https://imgfp.hotp.jp/IMGH/00/00/P000000000/P000000000_238.jpg',
        m: 'https://imgfp.hotp.jp/IMGH/00/00/P000000000/P000000000_168.jpg',
        s: 'https://imgfp.hotp.jp/IMGH/00/00/P000000000/P000000000_58_s.jpg',
      },
      logoImage: 'https://imgfp.hotp.jp/SYS/cmn/images/front_002/logo_hotopepper_264x45.png',
      largeArea: { code: 'Z011', name: '東京' },
      middleArea: { code: 'Y055', name: '新宿' },
      smallArea: { code: 'X005', name: '新宿東口' },
    });
  });

  test('店名と説明文はAPIの値を書き換えない', () => {
    const shop = toShop({ ...fullShop, name: '  ＡＢＣ 食堂  ', catch: 'ｶﾀｶﾅ　全角スペース' });
    expect(shop?.name).toBe('  ＡＢＣ 食堂  ');
    expect(shop?.catch).toBe('ｶﾀｶﾅ　全角スペース');
  });

  test('id と name しかない店でも落ちず、欠けた項目は既定値になる', () => {
    expect(toShop(sparseShop)).toEqual({
      id: 'J000000002',
      name: '喫茶 こもれび',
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
      url: '',
      photo: { l: null, m: null, s: null },
      logoImage: null,
      largeArea: null,
      middleArea: null,
      smallArea: null,
    });
  });

  test('id がない店は null を返す', () => {
    expect(toShop(shopWithoutId)).toBeNull();
    expect(toShop({ ...fullShop, id: '' })).toBeNull();
  });

  test('オブジェクトでない値を渡しても落ちず null を返す', () => {
    expect(toShop(null)).toBeNull();
    expect(toShop(undefined)).toBeNull();
    expect(toShop('J001234567')).toBeNull();
    expect(toShop(42)).toBeNull();
  });

  test('budget.code が空文字なら code は null', () => {
    const shop = toShop({ ...fullShop, budget: { code: '', name: '', average: '' } });
    expect(shop?.budget.code).toBeNull();
  });

  test('budget はあるが code がないときも code は null で、他の値は残す', () => {
    const shop = toShop({ ...fullShop, budget: { average: '3000円くらい' } });
    expect(shop?.budget).toEqual({ code: null, name: '', average: '3000円くらい' });
  });

  test('文字列で返った lat / lng / capacity を数値にする', () => {
    const shop = toShop({ ...fullShop, lat: '35.6912', lng: '139.7034', capacity: '120' });
    expect(shop?.lat).toBe(35.6912);
    expect(shop?.lng).toBe(139.7034);
    expect(shop?.capacity).toBe(120);
  });

  test('数値にできない lat / lng / capacity は null にする', () => {
    const shop = toShop({ ...fullShop, lat: '', lng: 'abc', capacity: '' });
    expect(shop?.lat).toBeNull();
    expect(shop?.lng).toBeNull();
    expect(shop?.capacity).toBeNull();
  });

  test('photo.pc がなければ写真はすべて null', () => {
    const shop = toShop({ ...fullShop, photo: { mobile: { l: 'https://example.com/l.jpg' } } });
    expect(shop?.photo).toEqual({ l: null, m: null, s: null });
  });

  test('項目の型が想定と違っても落ちない', () => {
    const shop = toShop({
      id: 'J000000003',
      name: '型の違う店',
      genre: 'G001',
      budget: null,
      urls: [],
      photo: 'https://example.com/a.jpg',
      large_area: 'Z011',
    });
    expect(shop).not.toBeNull();
    expect(shop?.genre).toEqual({ code: '', name: '', catch: '' });
    expect(shop?.budget.code).toBeNull();
    expect(shop?.url).toBe('');
    expect(shop?.photo).toEqual({ l: null, m: null, s: null });
    expect(shop?.largeArea).toBeNull();
  });
});
