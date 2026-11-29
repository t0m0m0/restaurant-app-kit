// 一覧から詳細画面へ店を渡すための、メモリ上だけの置き場。
// 店舗データは永続保存しない(規約)。アプリを閉じれば消え、SHOP_DATA_TTL_MS を過ぎたものは使わない。
import type { Shop } from '@/lib/types';

/**
 * 取得した店舗データを画面で使ってよい時間。規約の「24時間以内に破棄」より十分短くする。
 * 一覧(results.tsx)と詳細(shop/[id].tsx)の両方がこの値で古いデータを捨てる。
 */
export const SHOP_DATA_TTL_MS = 60 * 60 * 1000;

const shops = new Map<string, { shop: Shop; fetchedAt: number }>();

function isExpired(fetchedAt: number, now: number) {
  return now - fetchedAt > SHOP_DATA_TTL_MS;
}

/** 一覧で取得した店を覚える。fetchedAt は取得した時刻(TanStack Query の dataUpdatedAt) */
export function rememberShops(list: Shop[], fetchedAt: number, now = Date.now()) {
  for (const [id, entry] of shops) {
    if (isExpired(entry.fetchedAt, now)) shops.delete(id);
  }
  for (const shop of list) shops.set(shop.id, { shop, fetchedAt });
}

export function findShop(id: string, now = Date.now()): Shop | null {
  const entry = shops.get(id);
  if (!entry) return null;
  if (isExpired(entry.fetchedAt, now)) {
    shops.delete(id);
    return null;
  }
  return entry.shop;
}
