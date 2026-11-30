// 計測。送るのは予約ボタンのタップだけ。店舗データと位置情報は送らない
// (関数が受け取らないので、送りようがない)

export const RESERVE_TAP_EVENT = 'reserve_tap';

/** POST /api/events の本文 */
export type AppEventBody = { event: typeof RESERVE_TAP_EVENT };

const EVENTS_PATH = '/api/events';

/** 予約ボタンのタップを送る。失敗しても例外を投げない */
export async function sendReserveTap(fetchFn: typeof fetch = fetch): Promise<void> {
  const body: AppEventBody = { event: RESERVE_TAP_EVENT };
  try {
    await fetchFn(EVENTS_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    // 計測が失敗しても予約の操作には関係ないので、何もしない
  }
}
