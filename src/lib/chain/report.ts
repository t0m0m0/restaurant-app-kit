// チェーン店の報告。辞書にない店を、問い合わせフォーム(Google フォームの事前入力)で運営者に知らせてもらう。
// 端末には何も保存せず、判定も変えない。React やネットワークに依存しない純粋関数
import type { Shop } from '../shop';

import { judgeShop, type ChainKnowledge } from './judge';

/** 報告の本文の先頭に入れる文 */
export const CHAIN_REPORT_HEADING = 'チェーン店の報告';

/** 事前入力に使うフォームの設定 */
export type ChainReportForm = {
  /** フォームの URL(viewform) */
  url: string;
  /** 本文の項目の名前(entry.<数字>) */
  bodyEntryId: string;
};

/** 店舗詳細に報告のボタンを出すか。辞書になく、チェーンとは見なさない店だけに出す */
export function canReportChain(shop: Pick<Shop, 'name'>, knowledge: ChainKnowledge): boolean {
  return judgeShop(shop, knowledge).reason === 'none';
}

/**
 * 報告のフォームを開く URL。本文に報告の文と店舗IDを入れる。店名とブランド名は入れない。
 * フォームの URL か項目のIDが空なら null(ボタンを出さない)
 */
export function buildChainReportUrl(shop: Pick<Shop, 'id' | 'name'>, form: ChainReportForm): string | null {
  const formUrl = form.url.trim();
  const entryId = form.bodyEntryId.trim();
  if (formUrl === '' || entryId === '') return null;

  let url: URL;
  try {
    url = new URL(formUrl);
  } catch {
    return null;
  }
  // 店名は入れない(ホットペッパーの店名をフォームの回答に保存しないため)
  const body = `${CHAIN_REPORT_HEADING}\n店舗ID: ${shop.id}`;
  url.searchParams.set('usp', 'pp_url');
  url.searchParams.set(entryId, body);
  return url.toString();
}
