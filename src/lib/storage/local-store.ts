// Web 版の端末内保存。localStorage(と同じ形のもの)に JSON で保存する。
// expo-sqlite の Web 版は cross-origin isolation が要り、Safari やホットペッパーの写真と両立しないため使わない。
// 保存する内容は expo-sqlite 版(rules-store.ts、chain-store.ts)と同じ。店舗データは保存しない
import { brandKey } from '../chain/judge';
import type { ExclusionRule } from '../exclusion/types';

import type { BrandRecord } from './chain-store';
import { toRules } from './rules-store';

/** このモジュールが使う localStorage のメソッド */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const RULES_KEY = 'exclusion-rules';
const BRANDS_KEY = 'brand-verdicts';

/** 保存した JSON の配列を読む。ない、読めない、配列でない、のどれでも空の配列 */
function readArray(storage: KeyValueStorage, key: string): unknown[] {
  const raw = storage.getItem(key);
  if (raw === null) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

/** 保存したルールを、保存したときの順で読み込む。読めない項目は飛ばす */
export function loadRulesFrom(storage: KeyValueStorage): ExclusionRule[] {
  return readArray(storage, RULES_KEY).flatMap(toRules);
}

/** ルールの一覧をまるごと保存する。前に保存したルールのうち、rules にないものは消える */
export function saveRulesTo(storage: KeyValueStorage, rules: ExclusionRule[]): void {
  storage.setItem(RULES_KEY, JSON.stringify(rules));
}

/** 保存した JSON を、形を確かめてから判定結果に戻す。形が違えば undefined */
function toBrandRecord(value: unknown): BrandRecord | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const r = value as Record<string, unknown>;
  if (typeof r.key !== 'string' || typeof r.brand !== 'string' || typeof r.notChain !== 'boolean') {
    return undefined;
  }
  // 以前の版が保存した件数と、訂正のない記録は使わない
  return r.notChain ? { key: r.key, brand: r.brand, notChain: true } : undefined;
}

/** 保存した判定結果を、ブランド名(key)の順で読み込む。読めない項目は飛ばす */
export function loadBrandRecordsFrom(storage: KeyValueStorage): BrandRecord[] {
  return readArray(storage, BRANDS_KEY)
    .map(toBrandRecord)
    .filter((r): r is BrandRecord => r !== undefined)
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/** 「検索結果に表示する」の訂正をする(true)か取り消す(false) */
export function setNotChainIn(storage: KeyValueStorage, brand: string, notChain: boolean): void {
  const key = brandKey(brand);
  const records = loadBrandRecordsFrom(storage).filter((r) => r.key !== key);
  if (notChain) records.push({ key, brand, notChain: true });
  storage.setItem(BRANDS_KEY, JSON.stringify(records));
}
