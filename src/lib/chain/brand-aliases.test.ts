// 同梱の別名のリスト(brand-aliases.json)のデータと、それを使った判定(SPEC.md のフェーズ12)
import nsi from './brand-dictionary.json';
import data from './brand-aliases.json';
import { mergeBrandNames, removeAliasNames } from './brand-lists';
import collected from './chain-list.json';
import { brandKey, createBrandDictionary, judgeShop, type BrandAlias, type ChainKnowledge } from './judge';
import manual from './manual-chains.json';

type AliasEntry = BrandAlias & { note: string };

const entries: AliasEntry[] = data.aliases;
const sources = mergeBrandNames([nsi.brands, collected.brands, manual.brands.map((b) => b.name)]);
const aliasKeys = entries.flatMap((e) => e.names.map(brandKey));

function bundled(): ChainKnowledge {
  return { dictionary: createBrandDictionary(sources, entries), notChain: new Set<string>() };
}

describe('別名のリストのデータ', () => {
  test('まとめた先は辞書のブランドで、別名ではない', () => {
    const sourceKeys = new Set(sources.map(brandKey));
    const aliasKeySet = new Set(aliasKeys);

    expect(entries.filter((e) => !sourceKeys.has(brandKey(e.brand))).map((e) => e.brand)).toEqual([]);
    expect(entries.filter((e) => aliasKeySet.has(brandKey(e.brand))).map((e) => e.brand)).toEqual([]);
  });

  test('まとめた先は1つの項目にまとめる', () => {
    const brands = entries.map((e) => brandKey(e.brand));

    expect(brands.filter((key, i) => brands.indexOf(key) !== i)).toEqual([]);
  });

  test('同じ別名(brandKey が同じ)は1つだけ', () => {
    expect(aliasKeys.filter((key, i) => aliasKeys.indexOf(key) !== i)).toEqual([]);
  });

  test('別名はまとめた先と同じ名前ではなく、空でもない', () => {
    expect(entries.filter((e) => e.names.some((n) => brandKey(n) === brandKey(e.brand) || brandKey(n) === ''))).toEqual(
      [],
    );
  });

  test('どの項目にも別名と理由がある', () => {
    expect(entries.filter((e) => e.names.length === 0 || e.note.trim() === '').map((e) => e.brand)).toEqual([]);
  });

  test('手で足したリストに別名はない', () => {
    const keys = new Set(aliasKeys);

    expect(manual.brands.map((b) => b.name).filter((name) => keys.has(brandKey(name)))).toEqual([]);
  });
});

describe('同梱の辞書と別名での判定', () => {
  test('辞書の一覧には、まとめた先だけが残り、別名は出ない', () => {
    const listed = removeAliasNames(sources, entries).map(brandKey);

    expect(listed).toEqual(expect.arrayContaining(['しゃぶしゃぶ温野菜', 'プロント', '博多劇場'].map(brandKey)));
    expect(listed).not.toEqual(expect.arrayContaining([brandKey('温野菜')]));
    expect(listed).not.toEqual(expect.arrayContaining([brandKey('PRONTO')]));
  });

  test.each([
    '屋台屋 博多劇場 新宿東口店',
    '温野菜 新宿東口店',
    '大衆酒場 ちばチャン 新宿東口店',
    'イタリアン酒場 ちばチャンバル 新宿店',
    'キッサカバ PRONTO プロント 新橋店',
    'E PRONTO エプロント 新橋店',
    '元祖やきとり串八珍 新宿店',
    'スターバックスコーヒー 渋谷店',
    '安安 新宿店',
    '星乃珈琲 仙川',
    'ワインの酒場 ディプント 新宿店',
    'シュマッツ ビア ダイニング 神田',
    'TGI FRIDAYS ティージーアイ フライデーズ 渋谷店',
    '食べ飲み放題 大衆居酒屋 とりいちず 新宿店',
    '居酒屋 それゆけ!鶏ヤロー! 四ッ谷店',
    'ジンギスカン 楽太郎 池袋店',
  ])('「%s」はチェーン', (name) => {
    expect(judgeShop({ name }, bundled()).isChain).toBe(true);
  });
});
