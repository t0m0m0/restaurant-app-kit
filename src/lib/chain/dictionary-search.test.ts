import { searchBrands } from './dictionary-search';

const NAMES = [
  'CoCo壱番屋',
  'PRONTO',
  'ガスト',
  'ステーキガスト',
  'ドトールコーヒーショップ',
  'ラーメン山岡家',
  '丸源ラーメン',
  '鳥貴族',
];

describe('searchBrands: 入力が空', () => {
  test('空なら辞書のブランドをすべて辞書の順に返す', () => {
    expect(searchBrands(NAMES, '')).toEqual(NAMES);
  });

  test('空白だけ(全角の空白を含む)なら絞り込まない', () => {
    expect(searchBrands(NAMES, ' 　 ')).toEqual(NAMES);
  });
});

describe('searchBrands: 文字を含むブランドだけを返す', () => {
  test('前方だけでなく途中に含むものも返し、辞書の順を保つ', () => {
    expect(searchBrands(NAMES, 'ラーメン')).toEqual(['ラーメン山岡家', '丸源ラーメン']);
    expect(searchBrands(NAMES, 'ガスト')).toEqual(['ガスト', 'ステーキガスト']);
  });

  test('漢字でも絞り込める', () => {
    expect(searchBrands(NAMES, '貴族')).toEqual(['鳥貴族']);
  });

  test('一致するものがなければ空の一覧を返す', () => {
    expect(searchBrands(NAMES, 'サイゼリヤ')).toEqual([]);
  });

  test('渡した一覧を書き換えない', () => {
    const names = [...NAMES];
    searchBrands(names, 'ガスト');
    expect(names).toEqual(NAMES);
  });
});

describe('searchBrands: 表記の違いを区別しない', () => {
  test('ひらがなで入力してもカタカナのブランドに当たる', () => {
    expect(searchBrands(NAMES, 'がすと')).toEqual(['ガスト', 'ステーキガスト']);
  });

  test('半角カナで入力しても全角カナのブランドに当たる', () => {
    expect(searchBrands(NAMES, 'ﾄﾞﾄｰﾙ')).toEqual(['ドトールコーヒーショップ']);
  });

  test('全角英字で入力しても半角英字のブランドに当たる', () => {
    expect(searchBrands(NAMES, 'ＰＲＯＮＴＯ')).toEqual(['PRONTO']);
  });

  test('英字の大文字と小文字を区別しない', () => {
    expect(searchBrands(NAMES, 'coco')).toEqual(['CoCo壱番屋']);
    expect(searchBrands(NAMES, 'pronto')).toEqual(['PRONTO']);
    expect(searchBrands(NAMES, 'ｐｒｏｎｔｏ')).toEqual(['PRONTO']);
  });

  test('空白を区別しない', () => {
    expect(searchBrands(NAMES, 'ドトール コーヒー')).toEqual(['ドトールコーヒーショップ']);
  });
});
