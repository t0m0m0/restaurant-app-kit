import nsi from './brand-dictionary.json';
import table from './brand-genres.json';
import {
  BRAND_GENRES,
  createGenreLookup,
  groupBrandsByGenre,
  OTHER_GENRE,
  type GenreTable,
} from './brand-genres';
import { brandKey } from './judge';
import aliases from './brand-aliases.json';
import { mergeBrandNames, removeAliasNames } from './brand-lists';
import collected from './chain-list.json';
import manual from './manual-chains.json';

const sample: GenreTable = {
  ラーメン: ['一蘭', 'AFURI'],
  'カフェ・喫茶': ['ドトールコーヒーショップ', 'コメダ珈琲店'],
  '居酒屋・バー': ['鳥貴族'],
};

describe('createGenreLookup', () => {
  const genreOf = (brand: string) => createGenreLookup(sample)(brand);

  it('表にあるブランドはそのジャンル', () => {
    expect(genreOf('一蘭')).toBe('ラーメン');
    expect(genreOf('コメダ珈琲店')).toBe('カフェ・喫茶');
  });

  it('表記の違い(全角と半角、カタカナとひらがな、空白)は区別しない', () => {
    expect(genreOf('ＡＦＵＲＩ')).toBe('ラーメン');
    expect(genreOf('こめだ珈琲店')).toBe('カフェ・喫茶');
    expect(genreOf('鳥 貴族')).toBe('居酒屋・バー');
  });

  it('表にないブランドは「その他」', () => {
    expect(OTHER_GENRE).toBe('その他');
    expect(genreOf('まだない店')).toBe('その他');
  });
});

describe('groupBrandsByGenre', () => {
  const genreOf = (brand: string) => createGenreLookup(sample)(brand);

  it('ジャンルの順に分け、ジャンルの中は渡した順のまま。ブランドのないジャンルは出さない', () => {
    expect(
      groupBrandsByGenre(['コメダ珈琲店', '鳥貴族', 'AFURI', 'まだない店', '一蘭', 'ドトールコーヒーショップ'], genreOf),
    ).toEqual([
      { genre: 'ラーメン', brands: ['AFURI', '一蘭'] },
      { genre: '居酒屋・バー', brands: ['鳥貴族'] },
      { genre: 'カフェ・喫茶', brands: ['コメダ珈琲店', 'ドトールコーヒーショップ'] },
      { genre: 'その他', brands: ['まだない店'] },
    ]);
  });

  it('ジャンルを1つ選ぶと、そのジャンルだけを返す', () => {
    expect(groupBrandsByGenre(['コメダ珈琲店', '一蘭', 'AFURI'], genreOf, 'ラーメン')).toEqual([
      { genre: 'ラーメン', brands: ['一蘭', 'AFURI'] },
    ]);
  });

  it('選んだジャンルにブランドがなければ空', () => {
    expect(groupBrandsByGenre(['一蘭'], genreOf, '寿司')).toEqual([]);
  });

  it('ブランドがなければ空', () => {
    expect(groupBrandsByGenre([], genreOf)).toEqual([]);
  });
});

describe('ジャンルの表(brand-genres.json)', () => {
  const genres: GenreTable = table.genres;
  // 辞書の一覧に出るブランド(別名を除いたもの。フェーズ12)
  const listed = () =>
    removeAliasNames(mergeBrandNames([nsi.brands, collected.brands, manual.brands.map((b) => b.name)]), aliases.aliases);

  it('ジャンルは決めた分類のどれか', () => {
    const known: readonly string[] = BRAND_GENRES;
    expect(Object.keys(genres).filter((g) => !known.includes(g))).toEqual([]);
  });

  it('辞書のブランドはすべて、表のどれか1つのジャンルにある', () => {
    const count = new Map<string, number>();
    for (const names of Object.values(genres)) {
      for (const name of names) count.set(brandKey(name), (count.get(brandKey(name)) ?? 0) + 1);
    }
    const dictionary = listed();
    expect(dictionary.filter((name) => count.get(brandKey(name)) === undefined)).toEqual([]);
    expect(dictionary.filter((name) => (count.get(brandKey(name)) ?? 0) > 1)).toEqual([]);
  });

  it('表のブランドはすべて辞書の一覧にある。別名は表に入れない', () => {
    const keys = new Set(listed().map(brandKey));
    expect(
      Object.values(genres)
        .flat()
        .filter((name) => !keys.has(brandKey(name))),
    ).toEqual([]);
  });
});
