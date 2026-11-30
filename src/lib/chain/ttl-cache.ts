// 期限つきのメモリキャッシュ。サーバー側の件数確認(brand-count+api.ts)で使う

export type TtlCacheOptions = {
  /** 保存してから破棄するまでのミリ秒 */
  ttlMs: number;
  /** 現在時刻(ミリ秒)。テストで差し替える。初期値は Date.now */
  now?: () => number;
  /** 持つ件数の上限。超えたら古いものから捨てる */
  maxEntries?: number;
};

export type TtlCache<T> = {
  /** 期限内の値。期限が切れていたら捨てて undefined を返す */
  get(key: string): T | undefined;
  set(key: string, value: T): void;
  readonly size: number;
};

export function createTtlCache<T>(options: TtlCacheOptions): TtlCache<T> {
  // Date.now は呼ぶたびに引く。作ったときの関数を握ると、あとで時計を差し替えても効かない
  const { ttlMs, now = () => Date.now(), maxEntries = Infinity } = options;
  // Map は入れた順を保つ。入れ直すときは消してから入れ、いちばん新しい位置に移す
  const entries = new Map<string, { value: T; expiresAt: number }>();

  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (now() >= entry.expiresAt) {
        entries.delete(key);
        return undefined;
      }
      return entry.value;
    },
    set(key, value) {
      entries.delete(key);
      entries.set(key, { value, expiresAt: now() + ttlMs });
      while (entries.size > maxEntries) {
        const oldest = entries.keys().next().value;
        if (oldest === undefined) break;
        entries.delete(oldest);
      }
    },
    get size() {
      return entries.size;
    },
  };
}
