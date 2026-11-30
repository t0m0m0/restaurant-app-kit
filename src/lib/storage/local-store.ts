// Web 版の端末内保存。localStorage(と同じ形のもの)に JSON で保存する。
// 保存する内容は expo-sqlite 版(rules-store.ts、chain-store.ts)と同じ。店舗データは保存しない
import type { ExclusionRule } from '../exclusion/types';

import type { BrandRecord } from './chain-store';

/** このモジュールが使う localStorage のメソッド */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** 保存したルールを、保存したときの順で読み込む。読めない項目は飛ばす */
export function loadRulesFrom(_storage: KeyValueStorage): ExclusionRule[] {
  throw new Error('not implemented');
}

/** ルールの一覧をまるごと保存する */
export function saveRulesTo(_storage: KeyValueStorage, _rules: ExclusionRule[]): void {
  throw new Error('not implemented');
}

/** 保存した判定結果を、ブランド名の順で読み込む */
export function loadBrandRecordsFrom(_storage: KeyValueStorage): BrandRecord[] {
  throw new Error('not implemented');
}

/** 件数を保存する。ユーザーの訂正は変えない */
export function saveBrandCountTo(
  _storage: KeyValueStorage,
  _brand: string,
  _count: number,
  _checkedAt: number,
): void {
  throw new Error('not implemented');
}

/** 「チェーンではない」の訂正をする(true)か取り消す(false)。件数は変えない */
export function setNotChainIn(_storage: KeyValueStorage, _brand: string, _notChain: boolean): void {
  throw new Error('not implemented');
}
