import { applyExclusions } from '../exclusion/apply';
import type { ExclusionRule } from '../exclusion/types';
import type { Shop } from '../shop';

import {
  brandKey,
  brandsToCount,
  createBrandDictionary,
  createIsChain,
  judgeBrand,
  judgeShop,
  MAX_BRANDS_PER_SEARCH,
  type ChainKnowledge,
} from './judge';

function knowledge(parts: {
  dictionary?: string[];
  counts?: Record<string, number>;
  notChain?: string[];
} = {}): ChainKnowledge {
  return {
    dictionary: createBrandDictionary(parts.dictionary ?? []),
    counts: new Map(Object.entries(parts.counts ?? {}).map(([brand, n]) => [brandKey(brand), n])),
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

    expect(judgeBrand('鳥貴族', 5, k)).toEqual({ isChain: true, reason: 'dictionary' });
  });

  test('表記が揺れていても辞書に一致する', () => {
    const k = knowledge({ dictionary: ['スシロー'] });

    expect(judgeBrand('ｽｼﾛｰ', 5, k)).toEqual({ isChain: true, reason: 'dictionary' });
  });

  test('辞書に一致すれば、件数が少なくてもチェーン', () => {
    const k = knowledge({ dictionary: ['鳥貴族'], counts: { 鳥貴族: 1 } });

    expect(judgeBrand('鳥貴族', 5, k).isChain).toBe(true);
  });
});

describe('judgeBrand: 件数としきい値', () => {
  test('件数がしきい値以上ならチェーン', () => {
    const k = knowledge({ counts: { テスト酒場: 5 } });

    expect(judgeBrand('テスト酒場', 5, k)).toEqual({ isChain: true, reason: 'count', count: 5 });
  });

  test('件数がしきい値より多ければチェーン', () => {
    const k = knowledge({ counts: { テスト酒場: 37 } });

    expect(judgeBrand('テスト酒場', 5, k).isChain).toBe(true);
  });

  test('件数がしきい値未満ならチェーンではない', () => {
    const k = knowledge({ counts: { テスト酒場: 4 } });

    expect(judgeBrand('テスト酒場', 5, k)).toEqual({ isChain: false, reason: 'count', count: 4 });
  });

  test('しきい値はルールごとに変えられる', () => {
    const k = knowledge({ counts: { テスト酒場: 3 } });

    expect(judgeBrand('テスト酒場', 3, k).isChain).toBe(true);
    expect(judgeBrand('テスト酒場', 10, k).isChain).toBe(false);
  });

  test('件数がまだわからなければチェーンとは見なさない', () => {
    expect(judgeBrand('テスト酒場', 5, knowledge())).toEqual({ isChain: false, reason: 'unchecked' });
  });
});

describe('judgeBrand: ユーザーの訂正', () => {
  test('訂正は辞書より優先される', () => {
    const k = knowledge({ dictionary: ['鳥貴族'], notChain: ['鳥貴族'] });

    expect(judgeBrand('鳥貴族', 5, k)).toEqual({ isChain: false, reason: 'corrected' });
  });

  test('訂正は件数より優先される', () => {
    const k = knowledge({ counts: { 焼肉: 3000 }, notChain: ['焼肉'] });

    expect(judgeBrand('焼肉', 5, k)).toEqual({ isChain: false, reason: 'corrected' });
  });

  test('訂正は表記が揺れていても当たる', () => {
    const k = knowledge({ dictionary: ['スシロー'], notChain: ['ｽｼﾛｰ'] });

    expect(judgeBrand('すしろー', 5, k).isChain).toBe(false);
  });

  test('訂正していないブランドには効かない', () => {
    const k = knowledge({ dictionary: ['鳥貴族', 'スシロー'], notChain: ['スシロー'] });

    expect(judgeBrand('鳥貴族', 5, k).isChain).toBe(true);
  });

  test('辞書のブランドを訂正すると、それに前方一致する名前(空白区切り)にも効く', () => {
    const k = knowledge({ dictionary: ['プロント'], notChain: ['プロント'] });

    expect(judgeBrand('プロント イルバール PRONTO IL BAR', 5, k)).toEqual({ isChain: false, reason: 'corrected' });
  });

  test('辞書に長いブランドもあれば、いちばん長く一致するブランドの設定で決める', () => {
    const k = knowledge({ dictionary: ['IKEA', 'IKEA Bistro'], notChain: ['IKEA'] });

    expect(judgeBrand('IKEA Bistro', 5, k).isChain).toBe(true);
    expect(judgeBrand('IKEA Bistro Tokyo', 5, k).isChain).toBe(true);
    expect(judgeBrand('IKEA Tokyo', 5, k)).toEqual({ isChain: false, reason: 'corrected' });
  });

  test('辞書にない語の訂正は、その語で始まる名前には効かない', () => {
    const k = knowledge({ dictionary: ['プロント イルバール'], notChain: ['プロント'] });

    expect(judgeBrand('プロント イルバール', 5, k).isChain).toBe(true);
  });
});

describe('judgeShop と createIsChain', () => {
  test('店名から支店名を除いたブランド名で判定する', () => {
    const k = knowledge({ dictionary: ['鳥貴族'] });

    expect(judgeShop({ name: '鳥貴族 新宿東口店' }, 5, k)).toEqual({ isChain: true, reason: 'dictionary' });
    expect(judgeShop({ name: '鳥よし 新宿店' }, 5, k).isChain).toBe(false);
  });

  test('chain ルールの判定関数として applyExclusions に渡せる', () => {
    const k = knowledge({ dictionary: ['鳥貴族'], counts: { テスト酒場: 37, まちの食堂: 1 } });
    const shops = [
      shop('a', '鳥貴族 新宿東口店'),
      shop('b', 'テスト酒場 西口店'),
      shop('c', 'まちの食堂'),
      shop('d', 'はじめての店 本店'),
    ];
    const rules: ExclusionRule[] = [{ id: 'c1', type: 'chain', threshold: 5, enabled: true }];

    const { kept, excluded } = applyExclusions(shops, rules, { isChain: createIsChain(k) });

    expect(kept.map((s) => s.id)).toEqual(['c', 'd']);
    expect(excluded).toEqual([
      { shop: shops[0], ruleIds: ['c1'] },
      { shop: shops[1], ruleIds: ['c1'] },
    ]);
  });

  test('chain ルールのしきい値が判定関数に渡る', () => {
    const k = knowledge({ counts: { テスト酒場: 7 } });
    const shops = [shop('a', 'テスト酒場 西口店')];
    const isChain = createIsChain(k);

    const loose = applyExclusions(shops, [{ id: 'c1', type: 'chain', threshold: 5, enabled: true }], { isChain });
    const strict = applyExclusions(shops, [{ id: 'c1', type: 'chain', threshold: 10, enabled: true }], { isChain });

    expect(loose.excluded).toHaveLength(1);
    expect(strict.excluded).toHaveLength(0);
  });
});

describe('brandsToCount: 辞書に一致すれば件数確認をしない', () => {
  test('辞書に一致するブランドは件数確認の対象にしない', () => {
    const k = knowledge({ dictionary: ['鳥貴族', 'スシロー'] });
    const shops = [shop('a', '鳥貴族 新宿東口店'), shop('b', 'ｽｼﾛｰ 新宿店'), shop('c', 'テスト酒場 西口店')];

    expect(brandsToCount(shops, k)).toEqual(['テスト酒場']);
  });

  test('すべて辞書に一致すれば、件数確認をしない', () => {
    const k = knowledge({ dictionary: ['鳥貴族'] });

    expect(brandsToCount([shop('a', '鳥貴族 新宿東口店'), shop('b', '鳥貴族 西口店')], k)).toEqual([]);
  });
});

describe('brandsToCount: 判定がわかっているブランドを除く', () => {
  test('件数がわかっているブランドは確かめ直さない', () => {
    const k = knowledge({ counts: { テスト酒場: 2 } });

    expect(brandsToCount([shop('a', 'テスト酒場 西口店'), shop('b', 'まちの食堂')], k)).toEqual(['まちの食堂']);
  });

  test('ユーザーが訂正したブランドは確かめない', () => {
    const k = knowledge({ notChain: ['テスト酒場'] });

    expect(brandsToCount([shop('a', 'テスト酒場 西口店'), shop('b', 'まちの食堂')], k)).toEqual(['まちの食堂']);
  });

  test('辞書のブランドを訂正していれば、前方一致する名前も確かめない', () => {
    const k = knowledge({ dictionary: ['プロント'], notChain: ['プロント'] });

    expect(brandsToCount([shop('a', 'プロント イルバール 新宿店')], k)).toEqual([]);
  });

  test('同じブランドの店が何店あっても1回だけ確かめる。表記の揺れもまとめる', () => {
    const shops = [shop('a', 'テスト酒場 西口店'), shop('b', 'てすと酒場 東口店'), shop('c', 'テスト酒場　南口店')];

    expect(brandsToCount(shops, knowledge())).toEqual(['テスト酒場']);
  });

  test('店名が空の店は確かめない', () => {
    expect(brandsToCount([shop('a', ''), shop('b', '  ')], knowledge())).toEqual([]);
  });
});

describe('brandsToCount: 1回の検索で10ブランドまで', () => {
  const manyShops = Array.from({ length: 15 }, (_, i) => shop(`s${i}`, `ブランド${i} 新宿店`));

  test('上限は10ブランド', () => {
    expect(MAX_BRANDS_PER_SEARCH).toBe(10);
  });

  test('件数確認が要るブランドが10より多くても、10ブランドだけ返す', () => {
    const brands = brandsToCount(manyShops, knowledge());

    expect(brands).toHaveLength(10);
    expect(new Set(brands).size).toBe(10);
  });

  test('この検索ですでに頼んだブランドの数を上限に含める', () => {
    const alreadyRequested = new Set(['ブランド0', 'ブランド1', 'ブランド2'].map(brandKey));

    const brands = brandsToCount(manyShops, knowledge(), { alreadyRequested });

    expect(brands).toHaveLength(7);
    expect(brands).not.toEqual(expect.arrayContaining(['ブランド0']));
  });

  test('この検索ですでに10ブランド頼んでいたら、もう頼まない', () => {
    const alreadyRequested = new Set(Array.from({ length: 10 }, (_, i) => brandKey(`ブランド${i}`)));

    expect(brandsToCount(manyShops, knowledge(), { alreadyRequested })).toEqual([]);
  });

  test('すでに頼んだブランドは、返事が来る前でも頼み直さない', () => {
    const alreadyRequested = new Set([brandKey('テスト酒場')]);

    expect(brandsToCount([shop('a', 'テスト酒場 西口店')], knowledge(), { alreadyRequested })).toEqual([]);
  });

  test('上限は変えられる', () => {
    expect(brandsToCount(manyShops, knowledge(), { limit: 3 })).toHaveLength(3);
  });

  test('多くの店に出てくるブランドを先に、同じ数なら先に出てきたブランドを先にする', () => {
    const shops = [
      shop('a', 'まちの食堂'),
      shop('b', 'テスト酒場 西口店'),
      shop('c', 'ビストロ 青山'),
      shop('d', 'テスト酒場 東口店'),
      shop('e', 'ビストロ 青山 2号店'),
      shop('f', 'テスト酒場 南口店'),
    ];

    expect(brandsToCount(shops, knowledge(), { limit: 2 })).toEqual(['テスト酒場', 'ビストロ 青山']);
    expect(brandsToCount(shops, knowledge())).toEqual(['テスト酒場', 'ビストロ 青山', 'まちの食堂']);
  });
});

describe('judgeBrand: 辞書との空白区切りの前方一致', () => {
  test('ブランド名の先頭の語が辞書に一致すればチェーン', () => {
    const k = knowledge({ dictionary: ['テストカフェ'] });

    expect(judgeBrand('テストカフェ イルバール TESTCAFE IL BAR', 5, k)).toEqual({
      isChain: true,
      reason: 'dictionary',
    });
  });

  test('先頭から複数の語をつないだものが辞書に一致すればチェーン', () => {
    const k = knowledge({ dictionary: ['テスト カフェ'] });

    expect(judgeBrand('テスト カフェ ラウンジ', 5, k).isChain).toBe(true);
  });

  test('表記が揺れていても前方一致する', () => {
    const k = knowledge({ dictionary: ['テストカフェ'] });

    expect(judgeBrand('ﾃｽﾄｶﾌｪ　イルバール', 5, k).isChain).toBe(true);
  });

  test('語の途中では一致しない', () => {
    const k = knowledge({ dictionary: ['ガスト'] });

    expect(judgeBrand('ガストロノミア 銀座', 5, k)).toEqual({ isChain: false, reason: 'unchecked' });
  });

  test('先頭でない語が辞書に一致しても、前方一致とは見なさない', () => {
    const k = knowledge({ dictionary: ['テストカフェ'] });

    expect(judgeBrand('ビストロ テストカフェ', 5, k).isChain).toBe(false);
  });

  test('訂正は前方一致より優先される', () => {
    const k = knowledge({ dictionary: ['テストカフェ'], notChain: ['テストカフェ イルバール'] });

    expect(judgeBrand('テストカフェ イルバール', 5, k)).toEqual({ isChain: false, reason: 'corrected' });
  });

  test('店名から取り出したブランド名で前方一致を見る', () => {
    const k = knowledge({ dictionary: ['テストカフェ'] });

    expect(judgeShop({ name: 'テストカフェ イルバール TESTCAFE IL BAR 新宿南口店' }, 5, k)).toEqual({
      isChain: true,
      reason: 'dictionary',
    });
  });
});

describe('brandsToCount: 辞書に前方一致すれば件数確認をしない', () => {
  test('先頭の語が辞書に一致するブランドは件数確認の対象にしない', () => {
    const k = knowledge({ dictionary: ['テストカフェ'] });
    const shops = [shop('a', 'テストカフェ イルバール TESTCAFE IL BAR 新宿店'), shop('b', 'ガストロノミア 銀座店')];

    expect(brandsToCount(shops, k)).toEqual(['ガストロノミア']);
  });
});

describe('件数確認のブランド名: 支店名の前の駅や出口を表す語を除く', () => {
  test('支店名が2語に分かれる店名でも、ブランド名で件数確認する', () => {
    const shops = [shop('a', '四代目とりマル 新宿東口 ゴリラロード店'), shop('b', '四代目とりマル 渋谷駅前店')];

    expect(brandsToCount(shops, knowledge())).toEqual(['四代目とりマル']);
  });

  test('件数がわかっていれば、支店名が2語に分かれる店名もチェーンと判定する', () => {
    const k = knowledge({ counts: { 四代目とりマル: 120 } });

    expect(judgeShop({ name: '四代目とりマル 新宿東口 ゴリラロード店' }, 5, k)).toEqual({
      isChain: true,
      reason: 'count',
      count: 120,
    });
  });
});
