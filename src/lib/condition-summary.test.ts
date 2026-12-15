import { summarizeConditions, type MasterNames } from './condition-summary';
import { EMPTY_FILTERS, type SearchFilters } from './search-conditions';

const names: MasterNames = {
  genre: { G001: '居酒屋', G004: '和食', G008: '焼肉・ホルモン' },
  special: { SP001: '記念日におすすめ' },
  credit_card: { c01: 'VISA' },
};

function filters(patch: Partial<SearchFilters>): SearchFilters {
  return { ...EMPTY_FILTERS, ...patch };
}

describe('summarizeConditions', () => {
  test('何も指定していなければ空の文字列', () => {
    expect(
      summarizeConditions({ budgetLimit: null, filters: EMPTY_FILTERS }, { includeBudget: true, names }),
    ).toBe('');
    expect(
      summarizeConditions({ budgetLimit: null, filters: EMPTY_FILTERS }, { includeBudget: false, names }),
    ).toBe('');
  });

  test('予算は includeBudget のときだけ「3,000円以内」の形で出す', () => {
    const input = { budgetLimit: 3000, filters: filters({ flags: ['private_room'] }) };

    expect(summarizeConditions(input, { includeBudget: true, names })).toBe('3,000円以内・個室あり');
    expect(summarizeConditions(input, { includeBudget: false, names })).toBe('個室あり');
  });

  test('予算、キーワード、ジャンル、特集、クレジットカード、こだわり、宴会の人数の順につなぐ', () => {
    const input = {
      budgetLimit: 10000,
      filters: filters({
        partyCapacity: 10,
        flags: ['private_room'],
        creditCards: ['c01'],
        specials: ['SP001'],
        genres: ['G004'],
        keyword: '焼肉 個室',
      }),
    };

    expect(summarizeConditions(input, { includeBudget: true, names })).toBe(
      '10,000円以内・「焼肉 個室」・和食・記念日におすすめ・VISA・個室あり・10人以上の宴会',
    );
  });

  test('ジャンルは選んだ順に、こだわりは画面の並び(SEARCH_FLAGS)の順に、名前で出す', () => {
    const input = {
      budgetLimit: null,
      filters: filters({ genres: ['G008', 'G001'], flags: ['free_drink', 'private_room'] }),
    };

    expect(summarizeConditions(input, { includeBudget: true, names })).toBe(
      '焼肉・ホルモン・居酒屋・個室あり・飲み放題',
    );
  });

  test('マスタがないときは、種類ごとに件数で出し、コードは出さない', () => {
    const input = {
      budgetLimit: null,
      filters: filters({ genres: ['G001', 'G004'], specials: ['SP001'], creditCards: ['c01'] }),
    };

    const summary = summarizeConditions(input, { includeBudget: true });

    expect(summary).toBe('ジャンル2件・特集1件・クレジットカード1件');
    expect(summary).not.toMatch(/G00|SP0|c01/);
  });

  test('マスタにないコードがあるときは、その種類を件数で出す。ほかの種類は名前で出す', () => {
    const input = {
      budgetLimit: null,
      filters: filters({ genres: ['G004', 'G999'], specials: ['SP001'] }),
    };

    const summary = summarizeConditions(input, { includeBudget: true, names });

    expect(summary).toBe('ジャンル2件・記念日におすすめ');
    expect(summary).not.toContain('G999');
  });

  test('長いキーワードは表示だけ20文字で切って「…」を付ける。条件の値は変えない', () => {
    const keyword = 'あいうえおかきくけこさしすせそたちつてとなにぬねの';
    const input = { budgetLimit: null, filters: filters({ keyword }) };

    expect(summarizeConditions(input, { includeBudget: true, names })).toBe(
      '「あいうえおかきくけこさしすせそたちつてと…」',
    );
    expect(input.filters.keyword).toBe(keyword);
  });

  test('20文字ちょうどのキーワードは切らない。前後の空白は除き、空白だけなら出さない', () => {
    const twenty = 'あいうえおかきくけこさしすせそたちつてと';

    expect(
      summarizeConditions(
        { budgetLimit: null, filters: filters({ keyword: ` ${twenty} ` }) },
        { includeBudget: true },
      ),
    ).toBe(`「${twenty}」`);
    expect(
      summarizeConditions({ budgetLimit: null, filters: filters({ keyword: ' 　' }) }, { includeBudget: true }),
    ).toBe('');
  });

  test('項目の上限を渡すと、上限までを出して残りを「ほかN件」にする', () => {
    const input = {
      budgetLimit: 3000,
      filters: filters({ genres: ['G004'], flags: ['private_room', 'free_drink', 'lunch'] }),
    };

    expect(summarizeConditions(input, { includeBudget: true, names, maxItems: 2 })).toBe(
      '3,000円以内・和食・ほか3件',
    );
    expect(summarizeConditions(input, { includeBudget: true, names, maxItems: 4 })).toBe(
      '3,000円以内・和食・個室あり・飲み放題・ほか1件',
    );
    expect(summarizeConditions(input, { includeBudget: true, names, maxItems: 5 })).toBe(
      '3,000円以内・和食・個室あり・飲み放題・ランチあり',
    );
  });

  test('件数で出した種類も1項目として数える', () => {
    const input = {
      budgetLimit: null,
      filters: filters({ genres: ['G001', 'G004', 'G008'], flags: ['private_room', 'lunch'] }),
    };

    expect(summarizeConditions(input, { includeBudget: true, maxItems: 2 })).toBe(
      'ジャンル3件・個室あり・ほか1件',
    );
  });
});
