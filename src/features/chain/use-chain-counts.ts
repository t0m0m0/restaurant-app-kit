// 検索結果の店のブランドについて、件数確認(/api/brand-count)を頼み、結果を端末に覚える。
// 1回の検索(検索条件が同じあいだ)で頼むのは10ブランドまで。続きを読み込んでも合計で10ブランドを超えない
import { useEffect, useRef, useState } from 'react';

import { getJson } from '@/features/search/api';
import type { BrandCountResponse } from '@/lib/api-types';
import { brandKey, brandsToCount } from '@/lib/chain';
import type { Shop } from '@/lib/shop';

import { useChainVerdicts } from './chain-context';

/**
 * @param searchKey 検索条件を表す文字列。変わったら、頼んだブランドの数を数え直す
 * @param shops 件数確認の候補にする店(予算で残り、ほかの除外ルールでは外れていない店)
 * @param active チェーン除外のルールが有効なときだけ true
 * @returns 件数確認の返事を待っているあいだ true
 */
export function useChainCounts(searchKey: string, shops: Shop[], active: boolean): boolean {
  const { knowledge, loaded, recordCounts } = useChainVerdicts();
  // この検索で頼んだブランド。返事が来る前のものや、取れなかったものも数える
  // (取れなかったブランドを店が増えるたびに頼み直さないため)
  const requested = useRef<{ searchKey: string; keys: Set<string> }>({ searchKey, keys: new Set() });
  const [pending, setPending] = useState(0);

  useEffect(() => {
    if (!active || !loaded) return;
    if (requested.current.searchKey !== searchKey) {
      requested.current = { searchKey, keys: new Set() };
    }
    const brands = brandsToCount(shops, knowledge, { alreadyRequested: requested.current.keys });
    if (brands.length === 0) return;
    for (const brand of brands) requested.current.keys.add(brandKey(brand));

    const params = new URLSearchParams();
    for (const brand of brands) params.append('brand', brand);
    setPending((n) => n + 1);
    getJson<BrandCountResponse>('/api/brand-count', params)
      .then((res) => recordCounts(res.counts))
      .catch((e: unknown) => {
        // 確かめられなかったブランドはチェーンと見なさない(店を残す)。次の検索でまた確かめる
        console.warn('チェーンかどうかを確かめられませんでした', e instanceof Error ? e.message : e);
      })
      .finally(() => setPending((n) => n - 1));
  }, [active, loaded, searchKey, shops, knowledge, recordCounts]);

  return active && pending > 0;
}
