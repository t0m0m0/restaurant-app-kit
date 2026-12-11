import type { Shop } from '../shop';

import { brandKey, createBrandDictionary, type ChainKnowledge } from './judge';
import { buildChainReportUrl, canReportChain, CHAIN_REPORT_HEADING } from './report';

function knowledge(parts: { dictionary?: string[]; notChain?: string[] } = {}): ChainKnowledge {
  return {
    dictionary: createBrandDictionary(parts.dictionary ?? []),
    notChain: new Set((parts.notChain ?? []).map(brandKey)),
  };
}

function shop(id: string, name: string): Shop {
  return { id, name, genre: {} };
}

const FORM = {
  url: 'https://docs.google.com/forms/d/e/FORM_ID/viewform',
  bodyEntryId: 'entry.123456789',
};

/** 報告の URL のクエリを読む */
function params(url: string | null): URLSearchParams {
  if (url === null) throw new Error('URL が作られなかった');
  return new URL(url).searchParams;
}

describe('canReportChain', () => {
  test('辞書にない店には報告を出す', () => {
    expect(canReportChain(shop('J001', 'テスト酒場 新宿店'), knowledge({ dictionary: ['鳥貴族'] }))).toBe(true);
  });

  test('辞書に一致した店には報告を出さない', () => {
    expect(canReportChain(shop('J001', '鳥貴族 新宿店'), knowledge({ dictionary: ['鳥貴族'] }))).toBe(false);
  });

  test('空白区切りの前方一致で辞書に一致した店にも出さない', () => {
    expect(canReportChain(shop('J001', 'プロント イルバール 新宿店'), knowledge({ dictionary: ['プロント'] }))).toBe(false);
  });

  test('利用者が出すと選んだブランドの店には出さない', () => {
    const k = knowledge({ dictionary: ['鳥貴族'], notChain: ['鳥貴族'] });

    expect(canReportChain(shop('J001', '鳥貴族 新宿店'), k)).toBe(false);
  });
});

describe('buildChainReportUrl', () => {
  test('フォームの URL に、事前入力の印と本文のパラメータを付ける', () => {
    const url = buildChainReportUrl(shop('J000123456', 'テスト酒場 新宿店'), FORM);

    expect(url).not.toBeNull();
    const parsed = new URL(url as string);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(FORM.url);
    expect(parsed.searchParams.get('usp')).toBe('pp_url');
    const body = parsed.searchParams.get(FORM.bodyEntryId);
    expect(body).toContain(CHAIN_REPORT_HEADING);
    expect(body).toContain('J000123456');
  });

  test('値を URL エンコードする', () => {
    const url = buildChainReportUrl(shop('J000123456', 'テスト酒場'), FORM) as string;

    // 日本語や改行をそのまま URL に入れない
    expect(url).not.toContain(CHAIN_REPORT_HEADING);
    expect(url).not.toMatch(/\s/);
    expect(params(url).get(FORM.bodyEntryId)).toContain(CHAIN_REPORT_HEADING);
  });

  test('フォームの URL にもとからあるクエリは残す', () => {
    const url = buildChainReportUrl(shop('J000123456', 'テスト酒場'), {
      ...FORM,
      url: `${FORM.url}?hl=ja`,
    });

    expect(params(url).get('hl')).toBe('ja');
    expect(params(url).get('usp')).toBe('pp_url');
    expect(params(url).get(FORM.bodyEntryId)).toContain('J000123456');
  });

  test('店名とブランド名を入れない', () => {
    const url = buildChainReportUrl(shop('J000123456', '三代目テスト酒場 新宿東口店'), FORM) as string;
    const decoded = decodeURIComponent(url);

    expect(decoded).not.toContain('三代目テスト酒場');
    expect(decoded).not.toContain('新宿東口店');
    expect(params(url).get(FORM.bodyEntryId)).toContain('J000123456');
  });

  test('フォームの URL が空なら URL を作らない', () => {
    expect(buildChainReportUrl(shop('J000123456', 'テスト酒場'), { ...FORM, url: '' })).toBeNull();
  });

  test('本文の項目のIDが空なら URL を作らない', () => {
    expect(buildChainReportUrl(shop('J000123456', 'テスト酒場'), { ...FORM, bodyEntryId: '' })).toBeNull();
  });

  test('空白だけの URL や項目のIDも空とみなす', () => {
    expect(buildChainReportUrl(shop('J000123456', 'テスト酒場'), { url: '  ', bodyEntryId: FORM.bodyEntryId })).toBeNull();
    expect(buildChainReportUrl(shop('J000123456', 'テスト酒場'), { url: FORM.url, bodyEntryId: ' ' })).toBeNull();
  });
});
