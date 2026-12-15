import {
  conditionsFromRoute,
  conditionsToRoute,
  EMPTY_FILTERS,
  type RouteConditions,
  type SearchFilters,
} from './search-conditions';

const filters: SearchFilters = {
  genres: ['G004', 'G008'],
  creditCards: ['c01'],
  specials: ['SP001'],
  flags: ['private_room', 'free_drink'],
  partyCapacity: 10,
  keyword: '個室 新宿',
};

const current: RouteConditions = {
  mode: 'current',
  range: 1000,
  budgetLimit: 3000,
  filters,
};

const area: RouteConditions = {
  mode: 'area',
  range: 1000,
  largeArea: 'Z011',
  middleArea: 'Y055',
  smallArea: 'X150',
  budgetLimit: null,
  filters: EMPTY_FILTERS,
};

const coords = { lat: 35.69, lng: 139.7 };

describe('conditionsToRoute', () => {
  test('現在地: 座標、距離、題名、予算、絞り込み条件を入れる', () => {
    expect(conditionsToRoute(current, { label: '現在地から1km', coords })).toEqual({
      lat: '35.69',
      lng: '139.7',
      range: '1000',
      label: '現在地から1km',
      budget: '3000',
      genre: 'G004,G008',
      credit_card: 'c01',
      special: 'SP001',
      flags: 'private_room,free_drink',
      party: '10',
      q: '個室 新宿',
    });
  });

  test('エリア: 大エリアのコードも入れる。距離と座標は入れない。指定のない条件は入れない', () => {
    expect(conditionsToRoute(area, { label: '東口・歌舞伎町方面' })).toEqual({
      large_area: 'Z011',
      middle_area: 'Y055',
      small_area: 'X150',
      label: '東口・歌舞伎町方面',
    });
    expect(
      conditionsToRoute({ ...area, smallArea: undefined }, { label: '新宿' }),
    ).toEqual({ large_area: 'Z011', middle_area: 'Y055', label: '新宿' });
  });
});

describe('conditionsFromRoute', () => {
  test('現在地と距離、予算、絞り込み条件を復元する。座標は返さない', () => {
    const restored = conditionsFromRoute({
      lat: '35.69',
      lng: '139.7',
      range: '500',
      label: '現在地から500m',
      budget: '3000',
      genre: 'G004,G008',
      flags: 'private_room',
      q: '個室',
      search_id: 'abc',
    });

    expect(restored).toEqual({
      mode: 'current',
      range: 500,
      budgetLimit: 3000,
      filters: { ...EMPTY_FILTERS, genres: ['G004', 'G008'], flags: ['private_room'], keyword: '個室' },
      unknown: [],
    });
    expect(restored).not.toHaveProperty('lat');
    expect(restored).not.toHaveProperty('lng');
  });

  test('中エリア全体(小エリアなし)を復元する', () => {
    expect(
      conditionsFromRoute({ large_area: 'Z011', middle_area: 'Y055', label: '新宿' }),
    ).toEqual({
      mode: 'area',
      range: 1000,
      largeArea: 'Z011',
      middleArea: 'Y055',
      budgetLimit: null,
      filters: EMPTY_FILTERS,
      unknown: [],
    });
  });

  test('小エリアの指定を復元する', () => {
    expect(
      conditionsFromRoute({ large_area: 'Z011', middle_area: 'Y055', small_area: 'X150', budget: '1000' }),
    ).toMatchObject({
      mode: 'area',
      largeArea: 'Z011',
      middleArea: 'Y055',
      smallArea: 'X150',
      budgetLimit: 1000,
      unknown: [],
    });
  });

  test('往復: ホームの条件 → ルート → 復元で、条件が変わらない', () => {
    const route = conditionsToRoute(current, { label: '現在地から1km', coords });
    expect(conditionsFromRoute(route)).toEqual({ ...current, unknown: [] });

    const areaRoute = conditionsToRoute(area, { label: '東口' });
    expect(conditionsFromRoute(areaRoute)).toEqual({ ...area, unknown: [] });
  });

  test('予算だけ、距離だけ、エリアだけを変えても、ほかの条件は変わらない', () => {
    const fromCurrent = conditionsFromRoute(conditionsToRoute(current, { label: 'x', coords }))!;
    const budgetOnly = { ...fromCurrent, budgetLimit: 1000 };
    expect(conditionsFromRoute(conditionsToRoute(budgetOnly, { label: 'x', coords }))).toEqual({
      ...current,
      budgetLimit: 1000,
      unknown: [],
    });

    const rangeOnly = { ...fromCurrent, range: 3000 as const };
    expect(conditionsFromRoute(conditionsToRoute(rangeOnly, { label: 'x', coords }))).toEqual({
      ...current,
      range: 3000,
      unknown: [],
    });

    const withFilters = { ...area, budgetLimit: 5000, filters };
    const changedArea = { ...withFilters, middleArea: 'Y030', smallArea: undefined };
    expect(conditionsFromRoute(conditionsToRoute(changedArea, { label: '渋谷' }))).toEqual({
      ...withFilters,
      middleArea: 'Y030',
      smallArea: undefined,
      unknown: [],
    });
  });

  test('選べない距離は 1km に、選べない予算は指定なしに戻し、復元できなかった項目として返す', () => {
    expect(conditionsFromRoute({ lat: '35', lng: '139', range: '700', budget: '2500' })).toMatchObject({
      mode: 'current',
      range: 1000,
      budgetLimit: null,
      unknown: ['range', 'budget'],
    });
    expect(conditionsFromRoute({ lat: '35', lng: '139', budget: 'abc' })).toMatchObject({
      range: 1000,
      budgetLimit: null,
      unknown: ['range', 'budget'],
    });
  });

  test('large_area がない古い検索は、エリアを未選択にして復元できなかった項目として返す。ほかの条件は復元する', () => {
    expect(
      conditionsFromRoute({ middle_area: 'Y055', small_area: 'X150', label: '新宿', budget: '3000', q: '個室' }),
    ).toEqual({
      mode: 'area',
      range: 1000,
      budgetLimit: 3000,
      filters: { ...EMPTY_FILTERS, keyword: '個室' },
      unknown: ['area'],
    });
  });

  test('中エリアがないとき、エリアのコードの形が正しくないときは、エリアを未選択にする', () => {
    expect(conditionsFromRoute({ large_area: 'Z011', budget: '3000' })).toEqual({
      mode: 'area',
      range: 1000,
      budgetLimit: 3000,
      filters: EMPTY_FILTERS,
      unknown: ['area'],
    });
    expect(conditionsFromRoute({ large_area: 'Z011', middle_area: 'Y0 55' })).toMatchObject({
      mode: 'area',
      unknown: ['area'],
    });
  });

  test('小エリアの形だけが正しくないときは、中エリア全体として復元する', () => {
    expect(
      conditionsFromRoute({ large_area: 'Z011', middle_area: 'Y055', small_area: '<x>' }),
    ).toMatchObject({ largeArea: 'Z011', middleArea: 'Y055', smallArea: undefined, unknown: ['area'] });
  });

  test('場所がまったくないときは復元できない(undefined)', () => {
    expect(conditionsFromRoute({})).toBeUndefined();
    expect(conditionsFromRoute({ budget: '3000', q: '個室', label: '新宿' })).toBeUndefined();
    expect(conditionsFromRoute({ lat: '35' })).toBeUndefined();
  });

  test('絞り込み条件の壊れた値は読み飛ばす', () => {
    expect(
      conditionsFromRoute({ large_area: 'Z011', middle_area: 'Y055', genre: 'G004,bad code', flags: 'nope,lunch' }),
    ).toMatchObject({ filters: { ...EMPTY_FILTERS, genres: ['G004'], flags: ['lunch'] }, unknown: [] });
  });
});
