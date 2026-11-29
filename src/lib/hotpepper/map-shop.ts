// ホットペッパーのレスポンス(results.shop の要素)をアプリの Shop 型に変換する。
// サーバー側(+api.ts)からだけ使う。
import type { Shop } from '../shop';

/** shop 1件を変換する。id がないなど変換できないときは null */
export function toShop(_raw: unknown): Shop | null {
  throw new Error('not implemented');
}

/** results.shop を変換する。変換できない要素は捨てる */
export function toShops(_raw: unknown): Shop[] {
  throw new Error('not implemented');
}
