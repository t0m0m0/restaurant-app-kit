// Web 版の端末内保存。localStorage(と同じ形のもの)に JSON で保存する。
// expo-sqlite の Web 版は cross-origin isolation が要り、Safari やホットペッパーの写真と両立しないため使わない。
// 保存する内容は expo-sqlite 版(rules-store.ts、chain-store.ts)と同じ。店舗データは保存しない
import { brandKey } from '../chain/judge';
import type { ExclusionRule } from '../exclusion/types';

import type { BrandRecord } from './chain-store';
import { toRule } from './rules-store';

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
  return readArray(storage, RULES_KEY)
    .map(toRule)
    .filter((r): r is ExclusionRule => r !== undefined);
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
  const record: BrandRecord = { key: r.key, brand: r.brand, notChain: r.notChain };
  if (typeof r.count === 'number') record.count = r.count;
  if (typeof r.checkedAt === 'number') record.checkedAt = r.checkedAt;
  return record;
}

/** 保存した判定結果を、ブランド名(key)の順で読み込む。読めない項目は飛ばす */
export function loadBrandRecordsFrom(storage: KeyValueStorage): BrandRecord[] {
  return readArray(storage, BRANDS_KEY)
    .map(toBrandRecord)
    .filter((r): r is BrandRecord => r !== undefined)
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/** ブランドの判定結果を1件書き換える。なければ足す */
function upsertBrand(
  storage: KeyValueStorage,
  brand: string,
  change: (current: BrandRecord) => BrandRecord,
): void {
  const key = brandKey(brand);
  const records = loadBrandRecordsFrom(storage);
  const index = records.findIndex((r) => r.key === key);
  const current = index === -1 ? { key, brand, notChain: false } : records[index];
  const next = change({ ...current, brand });
  if (index === -1) records.push(next);
  else records[index] = next;
  storage.setItem(BRANDS_KEY, JSON.stringify(records));
}

/** 件数を保存する。ユーザーの訂正は変えない */
export function saveBrandCountTo(
  storage: KeyValueStorage,
  brand: string,
  count: number,
  checkedAt: number,
): void {
  upsertBrand(storage, brand, (r) => ({ ...r, count, checkedAt }));
}

/** 「検索結果に表示する」の訂正をする(true)か取り消す(false)。件数は変えない */
export function setNotChainIn(storage: KeyValueStorage, brand: string, notChain: boolean): void {
  upsertBrand(storage, brand, (r) => ({ ...r, notChain }));
}
