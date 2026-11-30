// ブランドのチェーン判定結果(件数とユーザーの訂正)を端末(expo-sqlite)から読み込み、画面に配る。
// 変更はその場で保存する。保存するのはブランド名と件数と訂正だけで、店舗データは保存しない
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

import { brandKey, type ChainKnowledge } from '@/lib/chain';
import {
  initChainStore,
  loadBrandRecords,
  saveBrandCount,
  setNotChain as saveNotChain,
  toChainKnowledge,
  type BrandRecord,
} from '@/lib/storage/chain-store';

import { BRAND_DICTIONARY } from './dictionary';

const DB_NAME = 'chain-verdicts.db';

type Value = {
  /** 判定に使う情報(辞書、件数、訂正) */
  knowledge: ChainKnowledge;
  /** 保存している判定結果 */
  records: BrandRecord[];
  /** 端末からの読み込みが終わったら true */
  loaded: boolean;
  /** 保存に失敗したら true。この起動中はメモリの内容で判定する */
  saveFailed: boolean;
  /** 件数確認の結果を覚える */
  recordCounts: (counts: { brand: string; count: number }[]) => void;
  /** 「チェーンではない」と訂正する(true)か、訂正を取り消す(false) */
  setNotChain: (brand: string, notChain: boolean) => void;
  /**
   * その検索で件数確認を頼んだブランド(brandKey)。検索結果と除外の内訳など、
   * 同じ検索を表示する画面すべてで共有し、1回の検索で10ブランドを超えないようにする
   */
  requestedBrands: (searchKey: string) => Set<string>;
};

// 覚えておく検索の数。古い検索から忘れる(忘れた検索をもう一度開くと、また10ブランドまで確かめる)
const MAX_REMEMBERED_SEARCHES = 20;

type Updater = (current: BrandRecord[]) => BrandRecord[];

const Context = createContext<Value | null>(null);

/** records の中の1つのブランドを書き換える。なければ足す */
function upsert(
  records: BrandRecord[],
  brand: string,
  change: (current: BrandRecord) => BrandRecord,
): BrandRecord[] {
  const key = brandKey(brand);
  const index = records.findIndex((r) => r.key === key);
  if (index === -1) return [...records, change({ key, brand, notChain: false })];
  const next = [...records];
  next[index] = change(records[index]);
  return next;
}

export function ChainVerdictsProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<BrandRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const db = useRef<Promise<SQLiteDatabase | null> | null>(null);
  // 保存は順に行う。読み込みが終わる前の変更も、読み込みのあとに保存される
  const queue = useRef<Promise<void>>(Promise.resolve());

  const persist = useCallback((save: (opened: SQLiteDatabase) => Promise<void>) => {
    queue.current = queue.current.then(async () => {
      const opened = await db.current;
      if (!opened) return;
      try {
        await save(opened);
      } catch (e) {
        console.warn('チェーン判定の結果を保存できませんでした', e);
        setSaveFailed(true);
      }
    });
  }, []);

  // 端末からの読み込みが終わる前の変更。読み込んだ内容の上にあとから当てる
  const loadedRef = useRef(false);
  const pending = useRef<Updater[]>([]);

  const change = useCallback((update: Updater) => {
    if (!loadedRef.current) pending.current.push(update);
    setRecords(update);
  }, []);

  useEffect(() => {
    let cancelled = false;
    db.current = (async () => {
      let saved: BrandRecord[] = [];
      let opened: SQLiteDatabase | null = null;
      try {
        opened = await openDatabaseAsync(DB_NAME);
        await initChainStore(opened);
        saved = await loadBrandRecords(opened);
      } catch (e) {
        console.warn('チェーン判定の結果を読み込めませんでした', e);
        opened = null;
        if (!cancelled) setSaveFailed(true);
      }
      if (!cancelled) {
        const merged = pending.current.reduce((rs, update) => update(rs), saved);
        pending.current = [];
        loadedRef.current = true;
        setRecords(merged);
        setLoaded(true);
      }
      return opened;
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const recordCounts = useCallback(
    (counts: { brand: string; count: number }[]) => {
      if (counts.length === 0) return;
      const checkedAt = Date.now();
      change((current) =>
        counts.reduce(
          (all, { brand, count }) => upsert(all, brand, (r) => ({ ...r, brand, count, checkedAt })),
          current,
        ),
      );
      persist(async (opened) => {
        for (const { brand, count } of counts) await saveBrandCount(opened, brand, count, checkedAt);
      });
    },
    [change, persist],
  );

  const setNotChain = useCallback(
    (brand: string, notChain: boolean) => {
      change((current) => upsert(current, brand, (r) => ({ ...r, brand, notChain })));
      persist((opened) => saveNotChain(opened, brand, notChain));
    },
    [change, persist],
  );

  const requested = useRef(new Map<string, Set<string>>());
  const requestedBrands = useCallback((searchKey: string) => {
    const map = requested.current;
    let keys = map.get(searchKey);
    if (!keys) {
      keys = new Set();
      map.set(searchKey, keys);
      while (map.size > MAX_REMEMBERED_SEARCHES) {
        const oldest = map.keys().next().value;
        if (oldest === undefined) break;
        map.delete(oldest);
      }
    }
    return keys;
  }, []);

  const knowledge = useMemo(() => toChainKnowledge(records, BRAND_DICTIONARY), [records]);

  const value = useMemo<Value>(
    () => ({ knowledge, records, loaded, saveFailed, recordCounts, setNotChain, requestedBrands }),
    [knowledge, records, loaded, saveFailed, recordCounts, setNotChain, requestedBrands],
  );

  return <Context value={value}>{children}</Context>;
}

export function useChainVerdicts() {
  const value = use(Context);
  if (!value) throw new Error('ChainVerdictsProvider の中で使ってください');
  return value;
}
