import type { Shop } from '../types';

/**
 * ホットペッパーの店舗1件をアプリの Shop に変換する。
 * 欠けている項目があっても例外を投げない。id がない(またはオブジェクトでない)ときは null を返す。
 */
export function toShop(raw: unknown): Shop | null {
  throw new Error('not implemented');
}
