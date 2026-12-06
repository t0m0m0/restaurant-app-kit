import {
  countFilters,
  EMPTY_FILTERS,
  filtersFromRoute,
  filtersToQuery,
  filtersToRoute,
  MAX_CODES,
  MAX_KEYWORD_LENGTH,
  parseSearchFilters,
  SEARCH_FLAGS,
  type SearchFilters,
} from './search-conditions';

const ALL_FLAG_KEYS = [
  'wifi', 'wedding', 'course', 'free_drink', 'free_food', 'private_room', 'horigotatsu', 'tatami',
  'cocktail', 'shochu', 'sake', 'wine', 'card', 'non_smoking', 'charter', 'ktai', 'parking',
  'barrier_free', 'sommelier', 'night_view', 'open_air', 'show', 'equipment', 'karaoke', 'band',
  'tv', 'lunch', 'midnight', 'midnight_meal', 'english', 'pet', 'child',
];

const full: SearchFilters = {
  genres: ['G001', 'G002'],
  creditCards: ['c01'],
  specials: ['SP00001'],
  flags: ['private_room', 'free_drink'],
  partyCapacity: 20,
  keyword: '新宿 個室',
};

function parse(query: string) {
  return parseSearchFilters(new URLSearchParams(query));
}

describe('SEARCH_FLAGS', () => {
  test('ホットペッパーのこだわり32個を、重複なく、名前とグループ付きで持つ', () => {
    expect(SEARCH_FLAGS.map((f) => f.key).sort()).toEqual([...ALL_FLAG_KEYS].sort());
    for (const flag of SEARCH_FLAGS) {
      expect(flag.label.trim()).not.toBe('');
      expect(flag.group.trim()).not.toBe('');
    }
  });
});

describe('EMPTY_FILTERS と countFilters', () => {
  test('何も指定していないと0件', () => {
    expect(countFilters(EMPTY_FILTERS)).toBe(0);
  });

  test('ジャンル、カード、特集、こだわりは選んだ数、人数とキーワードは1つずつ数える', () => {
    expect(countFilters(full)).toBe(2 + 1 + 1 + 2 + 1 + 1);
  });

  test('空白だけのキーワードは数えない', () => {
    expect(countFilters({ ...EMPTY_FILTERS, keyword: '  　 ' })).toBe(0);
  });
});

describe('filtersToQuery(クライアント → プロキシ)', () => {
  test('何も指定していなければ空', () => {
    expect(filtersToQuery(EMPTY_FILTERS).toString()).toBe('');
  });

  test('ジャンル、カード、特集は繰り返しで入れる', () => {
    const q = filtersToQuery(full);
    expect(q.getAll('genre')).toEqual(['G001', 'G002']);
    expect(q.getAll('credit_card')).toEqual(['c01']);
    expect(q.getAll('special')).toEqual(['SP00001']);
  });

  test('こだわりはオンのものを 1 で入れ、オフのものは入れない', () => {
    const q = filtersToQuery(full);
    expect(q.get('private_room')).toBe('1');
    expect(q.get('free_drink')).toBe('1');
    expect(q.has('wifi')).toBe(false);
  });

  test('人数とキーワードを入れる。キーワードは前後の空白を除く', () => {
    const q = filtersToQuery({ ...EMPTY_FILTERS, partyCapacity: 8, keyword: '  焼鳥 ' });
    expect(q.get('party_capacity')).toBe('8');
    expect(q.get('keyword')).toBe('焼鳥');
  });

  test('空白だけのキーワードは入れない', () => {
    expect(filtersToQuery({ ...EMPTY_FILTERS, keyword: '   ' }).has('keyword')).toBe(false);
  });
});

describe('filtersToRoute と filtersFromRoute(画面の間の受け渡し)', () => {
  test('何も指定していなければ空のオブジェクト', () => {
    expect(filtersToRoute(EMPTY_FILTERS)).toEqual({});
  });

  test('往復しても内容が変わらない', () => {
    expect(filtersFromRoute(filtersToRoute(full))).toEqual(full);
  });

  test('パラメータがなければ指定なしに戻る', () => {
    expect(filtersFromRoute({})).toEqual(EMPTY_FILTERS);
  });

  test('こだわりに知らない名前があれば読み飛ばす', () => {
    const route = { ...filtersToRoute(full), flags: 'private_room,nonexistent,wifi' };
    expect(filtersFromRoute(route).flags).toEqual(['private_room', 'wifi']);
  });

  test('人数が整数でない、1未満のときは指定なしにする', () => {
    for (const bad of ['abc', '0', '-3', '1.5', '']) {
      expect(filtersFromRoute({ ...filtersToRoute(full), party: bad }).partyCapacity).toBeNull();
    }
  });

  test('同じコードの重複は1つにする', () => {
    expect(filtersFromRoute({ genre: 'G001,G001,G002' }).genres).toEqual(['G001', 'G002']);
  });
});

describe('parseSearchFilters(プロキシの検査)', () => {
  test('何も指定がなければ、渡すパラメータもない', () => {
    expect(parse('')).toEqual({ ok: true, params: {} });
  });

  test('繰り返しもカンマ区切りも、カンマ区切りにそろえる', () => {
    expect(parse('genre=G001&genre=G002')).toEqual({ ok: true, params: { genre: 'G001,G002' } });
    expect(parse('genre=G001,G002')).toEqual({ ok: true, params: { genre: 'G001,G002' } });
    const mixed = parse('credit_card=c01&credit_card=c02,c03&special=SP00001');
    expect(mixed).toEqual({
      ok: true,
      params: { credit_card: 'c01,c02,c03', special: 'SP00001' },
    });
  });

  test('こだわりは 1 のものだけ渡し、0 は渡さない', () => {
    expect(parse('private_room=1&wifi=0&tatami=1')).toEqual({
      ok: true,
      params: { private_room: '1', tatami: '1' },
    });
  });

  test('こだわりが 0 と 1 以外ならエラー', () => {
    for (const v of ['2', 'true', '', 'yes']) {
      expect(parse(`private_room=${v}`).ok).toBe(false);
    }
  });

  test('宴会の人数は1以上9999以下の整数だけ', () => {
    expect(parse('party_capacity=50')).toEqual({ ok: true, params: { party_capacity: '50' } });
    for (const bad of ['0', '-1', 'abc', '1.5', '10000', '']) {
      expect(parse(`party_capacity=${bad}`).ok).toBe(false);
    }
  });

  test('キーワードは前後の空白を除いて渡す。空白だけなら渡さない。長すぎるとエラー', () => {
    expect(parse(`keyword=${encodeURIComponent('  新宿 個室 ')}`)).toEqual({
      ok: true,
      params: { keyword: '新宿 個室' },
    });
    expect(parse('keyword=%20%20')).toEqual({ ok: true, params: {} });
    expect(parse(`keyword=${'あ'.repeat(MAX_KEYWORD_LENGTH)}`).ok).toBe(true);
    expect(parse(`keyword=${'あ'.repeat(MAX_KEYWORD_LENGTH + 1)}`).ok).toBe(false);
  });

  test('コードの形が正しくなければエラー', () => {
    for (const bad of ['G001;x', 'G 001', '%E5%B1%85', 'a/b', '']) {
      expect(parse(`genre=${bad}`).ok).toBe(false);
    }
  });

  test(`コードは ${MAX_CODES} 個まで`, () => {
    const codes = (n: number) => Array.from({ length: n }, (_, i) => `G${String(i).padStart(3, '0')}`);
    expect(parse(`genre=${codes(MAX_CODES).join(',')}`).ok).toBe(true);
    expect(parse(`genre=${codes(MAX_CODES + 1).join(',')}`).ok).toBe(false);
  });

  test('予算、APIキーや、条件にないパラメータは渡さない', () => {
    expect(parse('budget=B002&key=secret&format=xml&count=1&order=1&id=J000000001')).toEqual({
      ok: true,
      params: {},
    });
  });
});
