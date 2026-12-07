import { brandKey } from './judge';
import { filterBrandsByState, searchBrands } from './dictionary-search';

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

describe('filterBrandsByState: スイッチの状態で絞り込む', () => {
  // 「検索結果に表示する」と訂正したブランドの brandKey
  const SHOWN = new Set([brandKey('ガスト'), brandKey('鳥貴族')]);

  test('「すべて」なら渡したブランドをすべて順のまま返す', () => {
    expect(filterBrandsByState(NAMES, SHOWN, 'all')).toEqual(NAMES);
  });

  test('「除外する」なら訂正していないブランドだけを順のまま返す', () => {
    expect(filterBrandsByState(NAMES, SHOWN, 'excluded')).toEqual([
      'CoCo壱番屋',
      'PRONTO',
      'ステーキガスト',
      'ドトールコーヒーショップ',
      'ラーメン山岡家',
      '丸源ラーメン',
    ]);
  });

  test('「表示する」なら訂正したブランドだけを順のまま返す', () => {
    expect(filterBrandsByState(NAMES, SHOWN, 'shown')).toEqual(['ガスト', '鳥貴族']);
  });

  test('訂正がなければ「表示する」は空、「除外する」はすべて', () => {
    expect(filterBrandsByState(NAMES, new Set(), 'shown')).toEqual([]);
    expect(filterBrandsByState(NAMES, new Set(), 'excluded')).toEqual(NAMES);
  });

  test('表記の違うブランド名にも訂正を当てる', () => {
    const shown = new Set([brandKey('がすと')]);
    expect(filterBrandsByState(['ｶﾞｽﾄ', 'ドトール'], shown, 'shown')).toEqual(['ｶﾞｽﾄ']);
    expect(filterBrandsByState(['ｶﾞｽﾄ', 'ドトール'], shown, 'excluded')).toEqual(['ドトール']);
  });

  test('文字の絞り込みと組み合わせられる', () => {
    expect(filterBrandsByState(searchBrands(NAMES, 'ガスト'), SHOWN, 'excluded')).toEqual([
      'ステーキガスト',
    ]);
  });

  test('渡した一覧を書き換えない', () => {
    const names = [...NAMES];
    filterBrandsByState(names, SHOWN, 'shown');
    expect(names).toEqual(NAMES);
  });
});
