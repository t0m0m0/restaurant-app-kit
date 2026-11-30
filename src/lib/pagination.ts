// 検索結果の追加取得。1回の読み込みで、表示できる店が MIN_KEPT_PER_LOAD 件になるまで
// 次のページを取る。ただし MAX_PAGES_PER_LOAD ページで打ち切り、総件数まで取り終えたらそれ以上は取らない
import type { SearchResponse } from './api-types';
import type { Shop } from './shop';

/** 1回の読み込みで、表示できる店がこの件数未満なら次のページを取る */
export const MIN_KEPT_PER_LOAD = 20;
/** 1回の読み込みで取るページの上限 */
export const MAX_PAGES_PER_LOAD = 5;

/** 開始位置(1始まり)を受け取り、検索プロキシから1ページ取る */
export type PageFetcher = (start: number) => Promise<SearchResponse>;

export type SearchBatch = {
  /** この読み込みで取った店(取った順。絞り込む前) */
  shops: Shop[];
  /** この読み込みで取ったページの開始位置 */
  starts: number[];
  /** 条件に合う総件数(最後に取ったページの results_available) */
  resultsAvailable: number;
  /** 次の読み込みの開始位置。総件数まで取り終えたら null */
  nextStart: number | null;
};

export type LoadBatchOptions = {
  /** この読み込みの最初のページの開始位置 */
  start: number;
  /** 取った店のうち、絞り込み(予算と除外)のあとに残る件数を返す */
  countKept: (shops: Shop[]) => number;
};

/** 1回の読み込みをする。表示できる店の件数は、この読み込みで取った店だけで数える */
export async function loadBatch(fetchPage: PageFetcher, options: LoadBatchOptions): Promise<SearchBatch> {
  const shops: Shop[] = [];
  const starts: number[] = [];
  let start: number | null = options.start;
  let resultsAvailable = 0;

  while (start !== null && starts.length < MAX_PAGES_PER_LOAD) {
    const page: SearchResponse = await fetchPage(start);
    starts.push(start);
    shops.push(...page.shops);
    resultsAvailable = page.resultsAvailable;

    const next: number = page.resultsStart + page.resultsReturned;
    // 空のページが返ったら、総件数の前でもそこで終える(取り続けないため)
    start = page.resultsReturned === 0 || next > resultsAvailable ? null : next;

    if (options.countKept(shops) >= MIN_KEPT_PER_LOAD) break;
  }

  return { shops, starts, resultsAvailable, nextStart: start };
}
