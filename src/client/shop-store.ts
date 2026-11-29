// 一覧から詳細画面へ店を渡すための、メモリ上だけの置き場。
// 店舗データは永続保存しない(規約)。アプリを閉じれば消え、SHOP_DATA_TTL_MS を過ぎたものは使わない。
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { Shop } from '@/lib/types';

/**
 * 取得した店舗データを画面で使ってよい時間。規約の「24時間以内に破棄」より十分短くする。
 * 一覧(results.tsx)と詳細(shop/[id].tsx)の両方がこの値で古いデータを捨てる。
 */
export const SHOP_DATA_TTL_MS = 60 * 60 * 1000;

const shops = new Map<string, { shop: Shop; fetchedAt: number }>();
const listeners = new Set<() => void>();

function isExpired(fetchedAt: number, now: number) {
  return now - fetchedAt > SHOP_DATA_TTL_MS;
}

/** 一覧で取得した店を覚える。fetchedAt は取得した時刻(TanStack Query の dataUpdatedAt) */
export function rememberShops(list: Shop[], fetchedAt: number, now = Date.now()) {
  for (const [id, entry] of shops) {
    if (isExpired(entry.fetchedAt, now)) shops.delete(id);
  }
  for (const shop of list) shops.set(shop.id, { shop, fetchedAt });
  listeners.forEach((listener) => listener());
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

/**
 * 画面で店を表示するためのフック。表示したままでも、期限が来た時点、アプリが前面に戻った時点、
 * 一覧が取り直して店が更新された時点で見直し、期限切れなら null を返す。
 */
export function useStoredShop(id: string | undefined): Shop | null {
  const [now, setNow] = useState(() => Date.now());
  const shop = id ? findShop(id, now) : null;
  const fetchedAt = id ? shops.get(id)?.fetchedAt : undefined;

  // 期限が来たら描き直す
  useEffect(() => {
    if (fetchedAt === undefined) return;
    const delay = Math.max(fetchedAt + SHOP_DATA_TTL_MS - Date.now() + 1000, 0);
    const timer = setTimeout(() => setNow(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [fetchedAt, now]);

  // アプリが前面に戻ったとき、一覧が店を更新したときに見直す
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    listeners.add(refresh);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') refresh();
    });
    return () => {
      listeners.delete(refresh);
      subscription.remove();
    };
  }, []);

  return shop;
}
