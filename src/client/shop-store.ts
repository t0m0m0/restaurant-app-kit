// 一覧から詳細画面へ店を渡すための、メモリ上だけの置き場。
// 店舗データは永続保存しない(規約)。アプリを閉じれば消え、24時間より前に古いものは捨てる。
import type { Shop } from '@/lib/types';

const MAX_AGE_MS = 60 * 60 * 1000; // 1時間(24時間以内に破棄する規約より短くしておく)

const shops = new Map<string, { shop: Shop; storedAt: number }>();

export function rememberShops(list: Shop[], now = Date.now()) {
  for (const [id, entry] of shops) {
    if (now - entry.storedAt > MAX_AGE_MS) shops.delete(id);
  }
  for (const shop of list) shops.set(shop.id, { shop, storedAt: now });
}

export function findShop(id: string, now = Date.now()): Shop | null {
  const entry = shops.get(id);
  if (!entry || now - entry.storedAt > MAX_AGE_MS) return null;
  return entry.shop;
}
