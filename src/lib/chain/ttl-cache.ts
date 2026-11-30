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
  void options;
  throw new Error('not implemented');
}
