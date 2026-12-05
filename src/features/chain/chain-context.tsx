// ユーザーの「チェーンではない」の訂正を端末(iOS と Android は expo-sqlite、Web は localStorage)から読み込み、画面に配る。
// 変更はその場で保存する。保存するのはブランド名と訂正だけで、店舗データは保存しない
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
import { openChainBackend, type ChainBackend } from '@/features/storage/backends';
import { toChainKnowledge, type BrandRecord } from '@/lib/storage/chain-store';

import { BRAND_DICTIONARY } from './dictionary';

type Value = {
  /** 判定に使う情報(辞書、訂正) */
  knowledge: ChainKnowledge;
  /** 保存している訂正 */
  records: BrandRecord[];
  /** 端末からの読み込みが終わったら true */
  loaded: boolean;
  /** 保存に失敗したら true。この起動中はメモリの内容で判定する */
  saveFailed: boolean;
  /** 「検索結果に表示する」と訂正する(true)か、訂正を取り消す(false) */
  setNotChain: (brand: string, notChain: boolean) => void;
};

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
  const db = useRef<Promise<ChainBackend | null> | null>(null);
  // 保存は順に行う。読み込みが終わる前の変更も、読み込みのあとに保存される
  const queue = useRef<Promise<void>>(Promise.resolve());

  const persist = useCallback((save: (opened: ChainBackend) => Promise<void>) => {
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
      let opened: ChainBackend | null = null;
      try {
        opened = await openChainBackend();
        saved = await opened.load();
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

  const setNotChain = useCallback(
    (brand: string, notChain: boolean) => {
      change((current) => upsert(current, brand, (r) => ({ ...r, brand, notChain })));
      persist((opened) => opened.setNotChain(brand, notChain));
    },
    [change, persist],
  );

  const knowledge = useMemo(() => toChainKnowledge(records, BRAND_DICTIONARY), [records]);

  const value = useMemo<Value>(
    () => ({ knowledge, records, loaded, saveFailed, setNotChain }),
    [knowledge, records, loaded, saveFailed, setNotChain],
  );

  return <Context value={value}>{children}</Context>;
}

export function useChainVerdicts() {
  const value = use(Context);
  if (!value) throw new Error('ChainVerdictsProvider の中で使ってください');
  return value;
}
