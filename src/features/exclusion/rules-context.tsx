// 除外ルールを端末(iOS と Android は expo-sqlite、Web は localStorage)から読み込み、画面に配る。変更はその場で保存する。
// ルールは端末から出さない(検索プロキシにも送らない)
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

import { openRuleBackend, type RuleBackend } from '@/features/storage/backends';
import {
  addRuleOnce,
  normalizeText,
  setChainEnabled,
  type ExclusionRule,
} from '@/lib/exclusion';

type Value = {
  rules: ExclusionRule[];
  /** 端末からの読み込みが終わったら true */
  loaded: boolean;
  /** 保存に失敗したら true。ルールはメモリに残っているので、この起動中は使える */
  saveFailed: boolean;
  /** 同じ内容のルール(キーワードは正規化した値、店は店舗ID、チェーン店は種類)があれば足さない */
  addRule: (rule: ExclusionRule) => void;
  /** id が同じルールを置き換える */
  updateRule: (rule: ExclusionRule) => void;
  removeRule: (id: string) => void;
  /**
   * 削除を取り消すときに、ルールを元の位置に戻す。precedingIds は削除したときに前にあったルールの id で、
   * そのうち残っている最後のものの直後に入れる(ほかの画面で前のルールが消えていても順が崩れない)。
   * 同じ id のルールか、同じ内容のルール(sameRule)があれば何もしない
   */
  insertRule: (rule: ExclusionRule, precedingIds: string[]) => void;
  setEnabled: (id: string, enabled: boolean) => void;
  /**
   * チェーン店の除外のオンオフ。ルールは1つだけで、なければオンにするときに作る。
   * 読み込みの前に押されても、読み込んだルールに当て直すので2つ目を作らない
   */
  setChainEnabled: (enabled: boolean) => void;
};

type Updater = (current: ExclusionRule[]) => ExclusionRule[];

const Context = createContext<Value | null>(null);

/** 内容が同じルールか。キーワードは正規化した値で、店は店舗IDで比べる */
export function sameRule(a: ExclusionRule, b: ExclusionRule): boolean {
  if (a.type === 'keyword' && b.type === 'keyword') {
    return normalizeText(a.value) === normalizeText(b.value);
  }
  if (a.type === 'shop_id' && b.type === 'shop_id') return a.value === b.value;
  return false;
}

/** ルールの id。端末の中で重ならなければよい */
export function newRuleId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ExclusionRulesProvider({ children }: { children: ReactNode }) {
  const [rules, setRules] = useState<ExclusionRule[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const db = useRef<Promise<RuleBackend | null> | null>(null);
  // 保存は順に行う。前の保存が終わる前に次の変更が来ても、最後の内容が残るようにする
  const queue = useRef<Promise<void>>(Promise.resolve());
  // 端末からの読み込みが終わる前の変更。読み込んだルールの上にあとから当てる。
  // 読み込みの前に保存すると、保存してあったルールを、変更だけの一覧で上書きして消してしまうため
  const loadedRef = useRef(false);
  const pending = useRef<Updater[]>([]);

  const persist = useCallback((next: ExclusionRule[]) => {
    queue.current = queue.current.then(async () => {
      const opened = await db.current;
      if (!opened) return;
      try {
        await opened.save(next);
        setSaveFailed(false);
      } catch (e) {
        console.warn('除外ルールを保存できませんでした', e);
        setSaveFailed(true);
      }
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    db.current = (async () => {
      let saved: ExclusionRule[] = [];
      let opened: RuleBackend | null = null;
      try {
        opened = await openRuleBackend();
        saved = await opened.load();
      } catch (e) {
        console.warn('除外ルールを読み込めませんでした', e);
        opened = null;
        if (!cancelled) setSaveFailed(true);
      }
      if (!cancelled) {
        // 読み込みの前に受けた変更を、読み込んだルールに当て直す
        // キーワードと店のルールにオンオフはない。以前にオフにしたまま残っているものは使われていなかったので、捨てる
        const active = saved.filter((r) => r.type === 'chain' || r.enabled);
        const merged = pending.current.reduce((rs, update) => update(rs), active);
        const hadPending = pending.current.length > 0;
        pending.current = [];
        loadedRef.current = true;
        setRules(merged);
        setLoaded(true);
        if ((hadPending || active.length !== saved.length) && opened) {
          // persist は db.current を待つので、この関数が返したあとに保存される
          persist(merged);
        }
      }
      return opened;
    })();
    return () => {
      cancelled = true;
    };
  }, [persist]);

  const change = useCallback(
    (update: Updater) => {
      if (!loadedRef.current) {
        // まだ保存しない。画面にはすぐ反映し、読み込みが終わったら当て直して保存する
        pending.current.push(update);
        setRules(update);
        return;
      }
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
      addRule: (rule) => change((rs) => addRuleOnce(rs, rule)),
      updateRule: (rule) => change((rs) => rs.map((r) => (r.id === rule.id ? rule : r))),
      removeRule: (id) =>
        change((rs) => (rs.some((r) => r.id === id) ? rs.filter((r) => r.id !== id) : rs)),
      insertRule: (rule, precedingIds) =>
        change((rs) => {
          if (rs.some((r) => r.id === rule.id || sameRule(r, rule))) return rs;
          const ids = new Set(precedingIds);
          const at = rs.findLastIndex((r) => ids.has(r.id)) + 1;
          return [...rs.slice(0, at), rule, ...rs.slice(at)];
        }),
      setEnabled: (id, enabled) =>
        change((rs) =>
          rs.map((r) => (r.id === id && r.enabled !== enabled ? { ...r, enabled } : r)),
        ),
      setChainEnabled: (enabled) => {
        // id は当てる前に決める(読み込みのあとに当て直しても同じ id になるように)
        const id = newRuleId();
        change((rs) => setChainEnabled(rs, enabled, id));
      },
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
