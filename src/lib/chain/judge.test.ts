import { applyExclusions } from '../exclusion/apply';
import type { ExclusionRule } from '../exclusion/types';
import type { Shop } from '../shop';

import { brandKey, createBrandDictionary, createIsChain, judgeBrand, judgeShop, type ChainKnowledge } from './judge';

function knowledge(parts: { dictionary?: string[]; notChain?: string[] } = {}): ChainKnowledge {
  return {
    dictionary: createBrandDictionary(parts.dictionary ?? []),
    notChain: new Set((parts.notChain ?? []).map(brandKey)),
  };
}

function shop(id: string, name: string): Shop {
  return { id, name, genre: {} };
}

describe('brandKey', () => {
  test('全角半角、ひらがなカタカナ、空白の違いをそろえる', () => {
    expect(brandKey('ｽｼﾛｰ')).toBe(brandKey('スシロー'));
    expect(brandKey('すしろー')).toBe(brandKey('スシロー'));
    expect(brandKey('ＣＡＦＥ ＢＬＵＥ')).toBe(brandKey('CAFEBLUE'));
  });
});

describe('judgeBrand: 辞書', () => {
  test('辞書に一致すればチェーン', () => {
    const k = knowledge({ dictionary: ['鳥貴族'] });

    expect(judgeBrand('鳥貴族', k)).toEqual({ isChain: true, reason: 'dictionary' });
  });

  test('表記が揺れていても辞書に一致する', () => {
    const k = knowledge({ dictionary: ['スシロー'] });

    expect(judgeBrand('ｽｼﾛｰ', k)).toEqual({ isChain: true, reason: 'dictionary' });
  });

  test('辞書になければ、店の数にかかわらずチェーンとは見なさない', () => {
    expect(judgeBrand('テスト酒場', knowledge({ dictionary: ['鳥貴族'] }))).toEqual({ isChain: false, reason: 'none' });
  });
});

describe('judgeBrand: ユーザーの訂正', () => {
  test('訂正は辞書より優先される', () => {
    const k = knowledge({ dictionary: ['鳥貴族'], notChain: ['鳥貴族'] });

    expect(judgeBrand('鳥貴族', k)).toEqual({ isChain: false, reason: 'corrected' });
  });

  test('訂正は表記が揺れていても当たる', () => {
    const k = knowledge({ dictionary: ['スシロー'], notChain: ['ｽｼﾛｰ'] });

    expect(judgeBrand('すしろー', k).isChain).toBe(false);
  });

  test('訂正していないブランドには効かない', () => {
    const k = knowledge({ dictionary: ['鳥貴族', 'スシロー'], notChain: ['スシロー'] });

    expect(judgeBrand('鳥貴族', k).isChain).toBe(true);
  });

  test('辞書のブランドを訂正すると、それに前方一致する名前(空白区切り)にも効く', () => {
    const k = knowledge({ dictionary: ['プロント'], notChain: ['プロント'] });

    expect(judgeBrand('プロント イルバール PRONTO IL BAR', k)).toEqual({ isChain: false, reason: 'corrected' });
  });

  test('辞書に長いブランドもあれば、いちばん長く一致するブランドの設定で決める', () => {
    const k = knowledge({ dictionary: ['IKEA', 'IKEA Bistro'], notChain: ['IKEA'] });

    expect(judgeBrand('IKEA Bistro', k).isChain).toBe(true);
    expect(judgeBrand('IKEA Bistro Tokyo', k).isChain).toBe(true);
    expect(judgeBrand('IKEA Tokyo', k)).toEqual({ isChain: false, reason: 'corrected' });
  });

  test('辞書にない語の訂正は、その語で始まる名前には効かない', () => {
    const k = knowledge({ dictionary: ['プロント イルバール'], notChain: ['プロント'] });

    expect(judgeBrand('プロント イルバール', k).isChain).toBe(true);
  });
});

describe('judgeShop と createIsChain', () => {
  test('店名から支店名を除いたブランド名で判定する', () => {
    const k = knowledge({ dictionary: ['鳥貴族'] });

    expect(judgeShop({ name: '鳥貴族 新宿東口店' }, k)).toEqual({ isChain: true, reason: 'dictionary' });
    expect(judgeShop({ name: '鳥よし 新宿店' }, k).isChain).toBe(false);
  });

  test('chain ルールの判定関数として applyExclusions に渡せる。しきい値はいらない', () => {
    const k = knowledge({ dictionary: ['鳥貴族'] });
    const shops = [shop('a', '鳥貴族 新宿東口店'), shop('b', 'テスト酒場 西口店'), shop('c', 'まちの食堂')];
    const rules: ExclusionRule[] = [{ id: 'c1', type: 'chain', enabled: true }];

    const { kept, excluded } = applyExclusions(shops, rules, { isChain: createIsChain(k) });

    expect(kept.map((s) => s.id)).toEqual(['b', 'c']);
    expect(excluded).toEqual([{ shop: shops[0], ruleIds: ['c1'] }]);
  });

  test('訂正したブランドの店は外れない', () => {
    const k = knowledge({ dictionary: ['鳥貴族'], notChain: ['鳥貴族'] });
    const rules: ExclusionRule[] = [{ id: 'c1', type: 'chain', enabled: true }];

    const { excluded } = applyExclusions([shop('a', '鳥貴族 新宿東口店')], rules, { isChain: createIsChain(k) });

    expect(excluded).toEqual([]);
  });
});

describe('judgeBrand: 辞書との空白区切りの前方一致', () => {
  test('ブランド名の先頭の語が辞書に一致すればチェーン', () => {
    const k = knowledge({ dictionary: ['テストカフェ'] });

    expect(judgeBrand('テストカフェ イルバール TESTCAFE IL BAR', k)).toEqual({
      isChain: true,
      reason: 'dictionary',
    });
  });

  test('先頭から複数の語をつないだものが辞書に一致すればチェーン', () => {
    const k = knowledge({ dictionary: ['テスト カフェ'] });

    expect(judgeBrand('テスト カフェ ラウンジ', k).isChain).toBe(true);
  });

  test('表記が揺れていても前方一致する', () => {
    const k = knowledge({ dictionary: ['テストカフェ'] });

    expect(judgeBrand('ﾃｽﾄｶﾌｪ　イルバール', k).isChain).toBe(true);
  });

  test('語の途中では一致しない', () => {
    const k = knowledge({ dictionary: ['ガスト'] });

    expect(judgeBrand('ガストロノミア 銀座', k)).toEqual({ isChain: false, reason: 'none' });
  });

  test('先頭でない語が辞書に一致しても、前方一致とは見なさない', () => {
    const k = knowledge({ dictionary: ['テストカフェ'] });

    expect(judgeBrand('ビストロ テストカフェ', k).isChain).toBe(false);
  });

  test('訂正は前方一致より優先される', () => {
    const k = knowledge({ dictionary: ['テストカフェ'], notChain: ['テストカフェ イルバール'] });

    expect(judgeBrand('テストカフェ イルバール', k)).toEqual({ isChain: false, reason: 'corrected' });
  });

  test('店名から取り出したブランド名で前方一致を見る', () => {
    const k = knowledge({ dictionary: ['テストカフェ'] });

    expect(judgeShop({ name: 'テストカフェ イルバール TESTCAFE IL BAR 新宿南口店' }, k)).toEqual({
      isChain: true,
      reason: 'dictionary',
    });
  });

  test('支店名が2語に分かれる店名も、ブランド名で辞書に一致する', () => {
    const k = knowledge({ dictionary: ['四代目とりマル'] });

    expect(judgeShop({ name: '四代目とりマル 新宿東口 ゴリラロード店' }, k).isChain).toBe(true);
  });
});
