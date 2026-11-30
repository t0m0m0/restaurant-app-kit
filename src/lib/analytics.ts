// 計測。送るのは予約ボタンのタップだけ。店舗データと位置情報は送らない
// (関数が受け取らないので、送りようがない)

export const RESERVE_TAP_EVENT = 'reserve_tap';

/** POST /api/events の本文 */
export type AppEventBody = { event: typeof RESERVE_TAP_EVENT };

/** 予約ボタンのタップを送る。失敗しても例外を投げない */
export async function sendReserveTap(_fetchFn: typeof fetch = fetch): Promise<void> {
  throw new Error('not implemented');
}
