// 検索結果の店のブランドについて、件数確認(/api/brand-count)を頼み、結果を端末に覚える。
// 1回の検索(「この条件で探す」を押してから次に押すまで)で頼むのは10ブランドまで。続きを読み込んでも、
// 同じ検索をほかの画面(除外の内訳)で開いても、合計で10ブランドを超えない
import { useEffect, useState } from 'react';

import { getJson } from '@/features/search/api';
import type { BrandCountResponse } from '@/lib/api-types';
import { brandKey, brandsToCount } from '@/lib/chain';
import type { Shop } from '@/lib/shop';

import { useChainVerdicts } from './chain-context';

/**
 * @param searchKey 1回の検索を表す文字列(検索のID)。変わったら、頼んだブランドの数を数え直す
 * @param shops 件数確認の候補にする店(予算で残り、ほかの除外ルールでは外れていない店)
 * @param active チェーン除外のルールが有効なときだけ true
 * @returns 件数確認の返事を待っているあいだ true
 */
export function useChainCounts(searchKey: string, shops: Shop[], active: boolean): boolean {
  const { knowledge, loaded, recordCounts, requestedBrands } = useChainVerdicts();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    if (!active || !loaded) return;
    // この検索で頼んだブランド。同じ検索を表示するほかの画面と共有する。
    // 返事が来る前のものや、取れなかったものも数える(取れなかったブランドを店が増えるたびに頼み直さないため)
    const requested = requestedBrands(searchKey);
    const brands = brandsToCount(shops, knowledge, { alreadyRequested: requested });
    if (brands.length === 0) return;
    for (const brand of brands) requested.add(brandKey(brand));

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
  }, [active, loaded, searchKey, shops, knowledge, recordCounts, requestedBrands]);

  return active && pending > 0;
}
