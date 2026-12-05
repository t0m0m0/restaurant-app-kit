// ブランド辞書の一覧をジャンルで分ける。表示の並べ方だけに使い、チェーンの判定には使わない。
// React やネットワークに依存しない純粋関数

/** ジャンル。一覧に並べる順 */
export const BRAND_GENRES = [
  'ラーメン',
  'うどん・そば',
  '丼・定食',
  '寿司',
  '和食',
  '焼肉・ホルモン',
  'ステーキ・ハンバーグ',
  '居酒屋・バー',
  'ファミレス・洋食',
  'イタリアン・ピザ',
  'ハンバーガー・ファストフード',
  'カレー',
  '中華・アジア',
  'カフェ・喫茶',
  'スイーツ・パン',
  'カラオケ',
  'その他',
] as const;

export type BrandGenre = (typeof BRAND_GENRES)[number];

/** ジャンルの表にないブランドを入れるジャンル */
export const OTHER_GENRE: BrandGenre = 'その他';

/** ジャンルの表。ジャンルごとのブランド名の一覧(src/lib/chain/brand-genres.json の形) */
export type GenreTable = Readonly<Record<string, readonly string[]>>;

/** ブランド名からジャンルを引く */
export type GenreLookup = (brand: string) => BrandGenre;

export type GenreSection = { genre: BrandGenre; brands: string[] };

/** ジャンルの表から、ブランド名でジャンルを引く関数を作る。表記の違い(brandKey が同じ)は区別しない */
export function createGenreLookup(_table: GenreTable): GenreLookup {
  throw new Error('not implemented');
}

/**
 * ブランド名をジャンルの順に分ける。ジャンルの中は渡した順のまま。ブランドのないジャンルは出さない。
 * genre を渡すと、そのジャンルだけを返す
 */
export function groupBrandsByGenre(
  _names: readonly string[],
  _genreOf: GenreLookup,
  _genre?: BrandGenre,
): GenreSection[] {
  throw new Error('not implemented');
}
