// Web 版の端末内保存。localStorage に保存する。
// expo-sqlite の Web 版は cross-origin isolation が要り、Safari(COEP credentialless に未対応)や
// ホットペッパーの写真(CORP ヘッダーなし)と両立しないため使わない。保存する内容は iOS と Android と同じ
import {
  loadBrandRecordsFrom,
  loadRulesFrom,
  saveBrandCountTo,
  saveRulesTo,
  setNotChainIn,
} from '@/lib/storage/local-store';

import type { ChainBackend, RuleBackend } from './backends';

export type { ChainBackend, RuleBackend } from './backends';

export async function openRuleBackend(): Promise<RuleBackend> {
  const storage = window.localStorage;
  return {
    load: async () => loadRulesFrom(storage),
    save: async (rules) => saveRulesTo(storage, rules),
  };
}

export async function openChainBackend(): Promise<ChainBackend> {
  const storage = window.localStorage;
  return {
    load: async () => loadBrandRecordsFrom(storage),
    saveBrandCount: async (brand, count, checkedAt) =>
      saveBrandCountTo(storage, brand, count, checkedAt),
    setNotChain: async (brand, notChain) => setNotChainIn(storage, brand, notChain),
  };
}
