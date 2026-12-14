import { mergeBrandNames, removeAliasNames } from './brand-lists';
import { createBrandDictionary, judgeBrand } from './judge';

describe('mergeBrandNames', () => {
  it('リストを順につなぐ', () => {
    expect(mergeBrandNames([['ガスト', 'すき家'], ['土間土間'], ['とりいちず']])).toEqual([
      'ガスト',
      'すき家',
      '土間土間',
      'とりいちず',
    ]);
  });

  it('表記の違いだけの重複は、最初に出てきた表記を残す', () => {
    expect(mergeBrandNames([['ビッグエコー'], ['ﾋﾞｯｸﾞｴｺｰ', 'びっぐえこー', '鳥貴族'], ['ビッグ エコー']])).toEqual([
      'ビッグエコー',
      '鳥貴族',
    ]);
  });

  it('空や空白だけの名前は捨てる', () => {
    expect(mergeBrandNames([['', ' 　', 'すき家']])).toEqual(['すき家']);
  });

  it('リストがなければ空', () => {
    expect(mergeBrandNames([])).toEqual([]);
  });

  it('つないだリストで辞書を作ると、どのリストの名前でもチェーンと判定する', () => {
    const dictionary = createBrandDictionary(mergeBrandNames([['ガスト'], ['土間土間'], ['とりいちず']]));
    const knowledge = { dictionary, notChain: new Set<string>() };
    expect(judgeBrand('土間土間', knowledge)).toEqual({ isChain: true, reason: 'dictionary' });
    expect(judgeBrand('とりいちず 恵比寿', knowledge)).toEqual({ isChain: true, reason: 'dictionary' });
  });
});

describe('removeAliasNames', () => {
  test('一覧から別名を除き、順は変えない', () => {
    expect(
      removeAliasNames(['しゃぶしゃぶ温野菜', '温野菜', 'プロント', 'PRONTO', '鳥貴族'], [
        { brand: 'しゃぶしゃぶ温野菜', names: ['温野菜'] },
        { brand: 'プロント', names: ['PRONTO', 'キッサカバ PRONTO プロント'] },
      ]),
    ).toEqual(['しゃぶしゃぶ温野菜', 'プロント', '鳥貴族']);
  });

  test('表記の違い(brandKey が同じ)も別名と見なす', () => {
    expect(removeAliasNames(['ﾌﾟﾛﾝﾄ', 'すき家', 'ＰＲＯＮＴＯ'], [{ brand: 'すき家', names: ['プロント', 'PRONTO'] }])).toEqual([
      'すき家',
    ]);
  });

  test('別名がなければそのまま', () => {
    expect(removeAliasNames(['すき家', '鳥貴族'], [])).toEqual(['すき家', '鳥貴族']);
  });
});
