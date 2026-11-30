// 除外ルールを端末(expo-sqlite)から読み込み、画面に配る。変更はその場で保存する。
// ルールは端末から出さない(検索プロキシにも送らない)
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import type { ExclusionRule } from '@/lib/exclusion';
import { initRuleStore, loadRules, saveRules } from '@/lib/storage/rules-store';

const DB_NAME = 'exclusion-rules.db';

type Value = {
  rules: ExclusionRule[];
  /** 端末からの読み込みが終わったら true */
  loaded: boolean;
  /** 保存に失敗したら true。ルールはメモリに残っているので、この起動中は使える */
  saveFailed: boolean;
  addRule: (rule: ExclusionRule) => void;
  /** id が同じルールを置き換える */
  updateRule: (rule: ExclusionRule) => void;
  removeRule: (id: string) => void;
  setEnabled: (id: string, enabled: boolean) => void;
};

const Context = createContext<Value | null>(null);

/** ルールの id。端末の中で重ならなければよい */
export function newRuleId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ExclusionRulesProvider({ children }: { children: ReactNode }) {
  const [rules, setRules] = useState<ExclusionRule[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const db = useRef<Promise<SQLiteDatabase | null> | null>(null);
  // 保存は順に行う。前の保存が終わる前に次の変更が来ても、最後の内容が残るようにする
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    db.current = (async () => {
      try {
        const opened = await openDatabaseAsync(DB_NAME);
        await initRuleStore(opened);
        const saved = await loadRules(opened);
        if (!cancelled) setRules(saved);
        return opened;
      } catch (e) {
        console.warn('除外ルールを読み込めませんでした', e);
        if (!cancelled) setSaveFailed(true);
        return null;
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((next: ExclusionRule[]) => {
    queue.current = queue.current.then(async () => {
      const opened = await db.current;
      if (!opened) return;
      try {
        await saveRules(opened, next);
        setSaveFailed(false);
      } catch (e) {
        console.warn('除外ルールを保存できませんでした', e);
        setSaveFailed(true);
      }
    });
  }, []);

  const change = useCallback(
    (update: (current: ExclusionRule[]) => ExclusionRule[]) => {
      setRules((current) => {
        const next = update(current);
        if (next !== current) persist(next);
        return next;
      });
    },
    [persist],
  );

  const value = useMemo<Value>(
    () => ({
      rules,
      loaded,
      saveFailed,
      addRule: (rule) => change((rs) => [...rs, rule]),
      updateRule: (rule) => change((rs) => rs.map((r) => (r.id === rule.id ? rule : r))),
      removeRule: (id) =>
        change((rs) => (rs.some((r) => r.id === id) ? rs.filter((r) => r.id !== id) : rs)),
      setEnabled: (id, enabled) =>
        change((rs) =>
          rs.map((r) => (r.id === id && r.enabled !== enabled ? { ...r, enabled } : r)),
        ),
    }),
    [rules, loaded, saveFailed, change],
  );

  return <Context value={value}>{children}</Context>;
}

export function useExclusionRules() {
  const value = use(Context);
  if (!value) throw new Error('ExclusionRulesProvider の中で使ってください');
  return value;
}
