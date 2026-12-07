// チェーン店の報告。辞書にない店を、問い合わせフォーム(Google フォームの事前入力)で運営者に知らせてもらう。
// 端末には何も保存せず、判定も変えない。React やネットワークに依存しない純粋関数
import type { Shop } from '../shop';

import type { ChainKnowledge } from './judge';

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
export function canReportChain(_shop: Pick<Shop, 'name'>, _knowledge: ChainKnowledge): boolean {
  throw new Error('not implemented');
}

/**
 * 報告のフォームを開く URL。本文に報告の文と店舗IDを入れる。店名とブランド名は入れない。
 * フォームの URL か項目のIDが空なら null(ボタンを出さない)
 */
export function buildChainReportUrl(_shop: Pick<Shop, 'id' | 'name'>, _form: ChainReportForm): string | null {
  throw new Error('not implemented');
}
