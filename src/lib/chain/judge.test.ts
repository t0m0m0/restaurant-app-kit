import { applyExclusions } from '../exclusion/apply';
import type { ExclusionRule } from '../exclusion/types';
import type { Shop } from '../shop';

import {
  brandKey,
  createBrandDictionary,
  createIsChain,
  judgeBrand,
  judgeShop,
  type BrandAlias,
  type ChainKnowledge,
} from './judge';

function knowledge(parts: { dictionary?: string[]; aliases?: BrandAlias[]; notChain?: string[] } = {}): ChainKnowledge {
  return {
    dictionary: createBrandDictionary(parts.dictionary ?? [], parts.aliases ?? []),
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

describe('ブランドの別名(フェーズ12)', () => {
  const onyasai: BrandAlias = { brand: 'しゃぶしゃぶ温野菜', names: ['温野菜'] };
  const chiba: BrandAlias = { brand: 'ちばチャン', names: ['大衆酒場 ちばチャン', 'イタリアン酒場 ちばチャンバル'] };

  test('別名に一致するブランド名はチェーン', () => {
    const k = knowledge({ dictionary: ['しゃぶしゃぶ温野菜'], aliases: [onyasai] });

    expect(judgeBrand('温野菜', k)).toEqual({ isChain: true, reason: 'dictionary' });
    expect(judgeBrand('しゃぶしゃぶ温野菜', k)).toEqual({ isChain: true, reason: 'dictionary' });
  });

  test('空白で区切った複数の語の別名にも、空白区切りの前方一致で一致する', () => {
    const k = knowledge({ dictionary: ['ちばチャン'], aliases: [chiba] });

    expect(judgeShop({ name: '大衆酒場 ちばチャン 新宿東口店' }, k).isChain).toBe(true);
    expect(judgeShop({ name: 'イタリアン酒場 ちばチャンバル 新宿店' }, k).isChain).toBe(true);
    expect(judgeBrand('大衆酒場ちばチャン 歌舞伎町', k).isChain).toBe(true);
  });

  test('別名も表記の揺れをそろえて比べる', () => {
    const k = knowledge({ dictionary: ['しゃぶしゃぶ温野菜'], aliases: [onyasai] });

    expect(judgeBrand('温野菜　別館', k).isChain).toBe(true);
  });

  test('別名でも語の途中では一致しない', () => {
    const k = knowledge({ dictionary: ['しゃぶしゃぶ温野菜'], aliases: [onyasai] });

    expect(judgeBrand('温野菜園 キッチン', k)).toEqual({ isChain: false, reason: 'none' });
  });

  test('別名でも、先頭でない語に一致するだけでは前方一致とは見なさない', () => {
    const k = knowledge({ dictionary: ['しゃぶしゃぶ温野菜'], aliases: [onyasai] });

    expect(judgeBrand('焼肉 温野菜', k).isChain).toBe(false);
  });

  test('まとめた先が辞書にない別名では、チェーンと判定しない', () => {
    const k = knowledge({ dictionary: ['鳥貴族'], aliases: [onyasai] });

    expect(judgeBrand('温野菜', k)).toEqual({ isChain: false, reason: 'none' });
  });

  test('別名は辞書のブランドとして数えない。辞書のリストにある名前も、別名にすれば数えない', () => {
    const dictionary = createBrandDictionary(['プロント', 'PRONTO', 'しゃぶしゃぶ温野菜'], [
      onyasai,
      { brand: 'プロント', names: ['PRONTO'] },
    ]);

    expect(dictionary.has(brandKey('しゃぶしゃぶ温野菜'))).toBe(true);
    expect(dictionary.has(brandKey('プロント'))).toBe(true);
    expect(dictionary.has(brandKey('温野菜'))).toBe(false);
    expect(dictionary.has(brandKey('PRONTO'))).toBe(false);
    expect(dictionary.size).toBe(2);
  });

  test('辞書のリストから別名に移した名前にも、今までどおり一致する', () => {
    const k = knowledge({ dictionary: ['プロント', 'PRONTO'], aliases: [{ brand: 'プロント', names: ['PRONTO'] }] });

    expect(judgeShop({ name: 'PRONTO プロント 新橋店' }, k).isChain).toBe(true);
  });

  test('まとめた先のブランドを訂正すると、別名で一致する店も表示する', () => {
    const k = knowledge({ dictionary: ['ちばチャン'], aliases: [chiba], notChain: ['ちばチャン'] });

    expect(judgeShop({ name: '大衆酒場 ちばチャン 新宿東口店' }, k)).toEqual({ isChain: false, reason: 'corrected' });
    expect(judgeShop({ name: 'イタリアン酒場 ちばチャンバル 新宿店' }, k).isChain).toBe(false);
    expect(judgeShop({ name: 'ちばチャン 新宿店' }, k).isChain).toBe(false);
  });

  test('別名の形の訂正は、その形で一致する店に効き、まとめた先の形の店には効かない', () => {
    const k = knowledge({ dictionary: ['しゃぶしゃぶ温野菜'], aliases: [onyasai], notChain: ['温野菜'] });

    expect(judgeShop({ name: '温野菜 新宿東口店' }, k)).toEqual({ isChain: false, reason: 'corrected' });
    expect(judgeBrand('温野菜 別館', k)).toEqual({ isChain: false, reason: 'corrected' });
    expect(judgeShop({ name: 'しゃぶしゃぶ温野菜 渋谷店' }, k)).toEqual({ isChain: true, reason: 'dictionary' });
  });

  test('辞書のリストから別名に移したブランドを前に訂正していれば、その名前で一致する店に効く', () => {
    const k = knowledge({
      dictionary: ['プロント', 'PRONTO'],
      aliases: [{ brand: 'プロント', names: ['PRONTO'] }],
      notChain: ['PRONTO'],
    });

    expect(judgeShop({ name: 'PRONTO プロント 新橋店' }, k).isChain).toBe(false);
    expect(judgeShop({ name: 'プロント 銀座店' }, k).isChain).toBe(true);
  });

  test('別名とブランド名が両方一致するときは、いちばん長く一致するもので決める', () => {
    const k = knowledge({
      dictionary: ['IKEA', 'IKEA Bistro'],
      aliases: [{ brand: 'IKEA Bistro', names: ['イケア ビストロ'] }],
      notChain: ['IKEA'],
    });

    expect(judgeBrand('イケア ビストロ 新三郷', k).isChain).toBe(true);
    expect(judgeBrand('IKEA Tokyo', k).isChain).toBe(false);
  });
});
