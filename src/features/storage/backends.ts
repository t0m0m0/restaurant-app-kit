// 端末内保存の入口。iOS と Android は expo-sqlite に保存する。Web 版は backends.web.ts(localStorage)
import { openDatabaseAsync } from 'expo-sqlite';

import type { ExclusionRule } from '@/lib/exclusion';
import {
  initChainStore,
  loadBrandRecords,
  saveBrandCount,
  setNotChain,
  type BrandRecord,
} from '@/lib/storage/chain-store';
import { initRuleStore, loadRules, saveRules } from '@/lib/storage/rules-store';

/** 除外ルールの保存先 */
export type RuleBackend = {
  load(): Promise<ExclusionRule[]>;
  /** 一覧をまるごと保存する */
  save(rules: ExclusionRule[]): Promise<void>;
};

/** チェーン判定の結果の保存先 */
export type ChainBackend = {
  load(): Promise<BrandRecord[]>;
  saveBrandCount(brand: string, count: number, checkedAt: number): Promise<void>;
  setNotChain(brand: string, notChain: boolean): Promise<void>;
};

export async function openRuleBackend(): Promise<RuleBackend> {
  const db = await openDatabaseAsync('exclusion-rules.db');
  await initRuleStore(db);
  return {
    load: () => loadRules(db),
    save: (rules) => saveRules(db, rules),
  };
}

export async function openChainBackend(): Promise<ChainBackend> {
  const db = await openDatabaseAsync('chain-verdicts.db');
  await initChainStore(db);
  return {
    load: () => loadBrandRecords(db),
    saveBrandCount: (brand, count, checkedAt) => saveBrandCount(db, brand, count, checkedAt),
    setNotChain: (brand, notChain) => setNotChain(db, brand, notChain),
  };
}
