import { mergeBrandNames } from './brand-lists';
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
    const knowledge = { dictionary, counts: new Map<string, number>(), notChain: new Set<string>() };
    expect(judgeBrand('土間土間', 5, knowledge)).toEqual({ isChain: true, reason: 'dictionary' });
    expect(judgeBrand('とりいちず 恵比寿', 5, knowledge)).toEqual({ isChain: true, reason: 'dictionary' });
  });
});
